"""SQL Validator — the critical safety layer for QueryTalk.

Uses sqlglot to parse SQL into an AST and enforces:
1. Only SELECT statements allowed
2. No stacked statements (semicolon injection)
3. No write operations hidden in subqueries or CTEs
4. Keyword blacklist as secondary defense
5. Comment stripping to prevent obfuscation
6. INTO OUTFILE / DUMPFILE detection
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Optional

import sqlglot
from sqlglot import exp


@dataclass
class ValidationResult:
    """Result of SQL validation."""

    is_valid: bool
    error_message: Optional[str] = None
    sanitized_sql: str = ""
    warnings: list[str] = field(default_factory=list)


# ── Dangerous statement types that must NEVER appear ───────────────────
_FORBIDDEN_TYPES = (
    exp.Insert,
    exp.Update,
    exp.Delete,
    exp.Drop,
    exp.Alter,
    exp.Create,
    exp.Command,
)

# ── Secondary keyword blacklist (belt-and-suspenders) ──────────────────
_DANGEROUS_KEYWORDS_PATTERN = re.compile(
    r"\b(?:INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|DROP\s+|ALTER\s+|"
    r"TRUNCATE\s+|GRANT\s+|REVOKE\s+|EXEC(?:UTE)?\s+|CALL\s+|"
    r"INTO\s+(?:OUTFILE|DUMPFILE)|LOAD\s+DATA|CREATE\s+|REPLACE\s+INTO)\b",
    re.IGNORECASE,
)

# ── Semicolon detection (stacked statement indicator) ──────────────────
_STACKED_STMT_PATTERN = re.compile(r";\s*\S")


def _strip_sql_comments(sql: str) -> str:
    """Remove SQL single-line (--) and multi-line (/* */) comments."""
    # Multi-line comments
    sql = re.sub(r"/\*.*?\*/", " ", sql, flags=re.DOTALL)
    # Single-line comments
    sql = re.sub(r"--[^\n]*", " ", sql)
    return sql.strip()


def _walk_ast(node: exp.Expression) -> bool:
    """Recursively walk the AST and return True if any forbidden node is found."""
    if isinstance(node, _FORBIDDEN_TYPES):
        return True
    for child in node.walk():
        if isinstance(child, _FORBIDDEN_TYPES):
            return True
    return False


def _detect_forbidden_type_name(node: exp.Expression) -> str | None:
    """Return a human-readable name for the first forbidden operation found."""
    type_names = {
        exp.Insert: "INSERT",
        exp.Update: "UPDATE",
        exp.Delete: "DELETE",
        exp.Drop: "DROP",
        exp.Alter: "ALTER",
        exp.Create: "CREATE",
        exp.Command: "COMMAND/EXEC",
    }
    for child in node.walk():
        for forbidden_type, name in type_names.items():
            if isinstance(child, forbidden_type):
                return name
    return None


def validate_sql(sql: str) -> ValidationResult:
    """Validate a SQL string for safety.

    Returns a ValidationResult indicating whether the query is safe to execute.
    This is the ONLY gateway through which SQL should pass before execution.
    """
    # ── Step 0: Basic sanity checks ────────────────────────────────────
    if not sql or not sql.strip():
        return ValidationResult(
            is_valid=False,
            error_message="Empty query — nothing to execute.",
        )

    original_sql = sql.strip()

    # ── Step 1: Strip comments to prevent obfuscation ──────────────────
    stripped_sql = _strip_sql_comments(original_sql)
    if not stripped_sql:
        return ValidationResult(
            is_valid=False,
            error_message="Query contains only comments — nothing to execute.",
        )

    # ── Step 2: Quick keyword blacklist check (pre-parse) ──────────────
    kw_match = _DANGEROUS_KEYWORDS_PATTERN.search(stripped_sql)
    if kw_match:
        return ValidationResult(
            is_valid=False,
            error_message=(
                f"Blocked: detected dangerous operation '{kw_match.group().strip()}'. "
                f"QueryTalk only allows read-only SELECT queries for your safety."
            ),
        )

    # ── Step 3: Check for TRUNCATE keyword (not always caught by regex above)
    if re.search(r"\bTRUNCATE\b", stripped_sql, re.IGNORECASE):
        return ValidationResult(
            is_valid=False,
            error_message=(
                "Blocked: TRUNCATE is a data-destroying operation. "
                "QueryTalk only allows read-only SELECT queries."
            ),
        )

    # ── Step 4: Parse with sqlglot ─────────────────────────────────────
    try:
        statements = sqlglot.parse(stripped_sql)
    except sqlglot.errors.ParseError as e:
        return ValidationResult(
            is_valid=False,
            error_message=f"SQL syntax error: {e}",
        )

    # Filter out None/empty results from parse
    statements = [s for s in statements if s is not None]

    if not statements:
        return ValidationResult(
            is_valid=False,
            error_message="Could not parse any valid SQL statement.",
        )

    # ── Step 5: Reject stacked statements ──────────────────────────────
    if len(statements) > 1:
        return ValidationResult(
            is_valid=False,
            error_message=(
                "Blocked: multiple statements detected (possible SQL injection). "
                "Only a single SELECT statement is allowed per query."
            ),
        )

    stmt = statements[0]

    # ── Step 6: Verify it's a SELECT statement ─────────────────────────
    _ALLOWED_TYPES = (exp.Select, exp.Union, exp.Intersect, exp.Except)
    if not isinstance(stmt, _ALLOWED_TYPES):
        # Allow UNION/INTERSECT/EXCEPT which are read-only set operations
        type_name = type(stmt).__name__
        return ValidationResult(
            is_valid=False,
            error_message=(
                f"Blocked: detected a {type_name} statement. "
                f"QueryTalk only allows SELECT queries — no data modification."
            ),
        )

    # ── Step 7: Deep-walk the AST for hidden write operations ──────────
    forbidden_name = _detect_forbidden_type_name(stmt)
    if forbidden_name:
        return ValidationResult(
            is_valid=False,
            error_message=(
                f"Blocked: found a {forbidden_name} operation hidden within the query. "
                f"QueryTalk only allows pure read-only SELECT queries."
            ),
        )

    # ── Step 8: Check for INTO OUTFILE / DUMPFILE in AST ───────────────
    sql_upper = stripped_sql.upper()
    if "INTO OUTFILE" in sql_upper or "INTO DUMPFILE" in sql_upper:
        return ValidationResult(
            is_valid=False,
            error_message=(
                "Blocked: SELECT ... INTO OUTFILE/DUMPFILE writes data to disk. "
                "This is not allowed."
            ),
        )

    # ── Step 9: Build sanitized SQL from the AST ──────────────────────
    # Regenerating from AST ensures any obfuscation is normalized
    try:
        sanitized = stmt.sql()
    except Exception:
        sanitized = stripped_sql

    # ── Step 10: Collect warnings ──────────────────────────────────────
    warnings: list[str] = []
    if original_sql != stripped_sql:
        warnings.append("SQL comments were stripped for safety analysis.")

    return ValidationResult(
        is_valid=True,
        sanitized_sql=sanitized,
        warnings=warnings,
    )


def check_user_intent_safety(user_question: str) -> Optional[str]:
    """Pre-check the natural language question for obvious write intents.

    Returns an error message if the question clearly asks for data modification,
    or None if it seems like a read request.
    """
    write_patterns = re.compile(
        r"\b(?:delete|remove|drop|truncate|destroy|wipe|erase|clear|purge|"
        r"insert|add|create|update|modify|change|alter|set|replace|"
        r"grant|revoke)\b",
        re.IGNORECASE,
    )

    # Context-aware: these words might appear in SELECT contexts
    # ("show me changes", "list deleted items") so we look for strong signals
    strong_write_signals = re.compile(
        r"\b(?:delete\s+all|drop\s+(?:table|database|index)|truncate\s+|"
        r"remove\s+all|wipe\s+|erase\s+all|insert\s+into|"
        r"update\s+\w+\s+set)\b",
        re.IGNORECASE,
    )

    match = strong_write_signals.search(user_question)
    if match:
        return (
            f"Your request appears to involve a data-modifying operation "
            f"('{match.group().strip()}'). QueryTalk is a read-only tool — "
            f"it can only run SELECT queries to retrieve data, never modify it. "
            f"Please rephrase as a read-only question."
        )

    return None
