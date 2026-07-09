"""Schema Mapper — converts the SchemaMap into a compact text representation
for inclusion in LLM prompts.

The goal is to give the model enough context to write correct SQL without
overwhelming its context window on large schemas.
"""

from __future__ import annotations

from app.models.schemas import SchemaMap, TableInfo


def schema_to_prompt_context(schema: SchemaMap, max_tables: int = 50) -> str:
    """Convert a SchemaMap to a compact, LLM-friendly text block.

    Format per table:
        TABLE customers (
          id: INTEGER [PK],
          name: VARCHAR(100),
          email: VARCHAR(200),
          country: VARCHAR(50),
          created_at: DATETIME
        )
        → FK: orders.customer_id → customers.id

    Args:
        schema: The introspected database schema.
        max_tables: Maximum number of tables to include (to avoid huge prompts).

    Returns:
        A multi-line string suitable for embedding in an LLM system prompt.
    """
    if not schema.tables:
        return "No tables found in the database."

    tables_to_show = schema.tables[:max_tables]
    parts: list[str] = []

    header = f"Database: {schema.database_name or 'Connected DB'} ({schema.database_type or 'SQL'})"
    parts.append(header)
    parts.append(f"Tables: {len(schema.tables)}")
    if len(schema.tables) > max_tables:
        parts.append(f"(Showing first {max_tables} of {len(schema.tables)} tables)")
    parts.append("")

    for table in tables_to_show:
        parts.append(_format_table(table))
        parts.append("")

    return "\n".join(parts)


def _format_table(table: TableInfo) -> str:
    """Format a single table as a compact text block."""
    lines: list[str] = []

    # Table header with optional row count
    header = f"TABLE {table.name}"
    if table.row_count is not None:
        header += f"  (~{table.row_count:,} rows)"
    lines.append(header)

    # Columns
    lines.append("(")
    for col in table.columns:
        col_parts = [f"  {col.name}: {col.type}"]
        annotations = []
        if col.primary_key:
            annotations.append("PK")
        if not col.nullable:
            annotations.append("NOT NULL")
        if col.default:
            annotations.append(f"DEFAULT {col.default}")
        if annotations:
            col_parts.append(f" [{', '.join(annotations)}]")
        lines.append("".join(col_parts) + ",")
    lines.append(")")

    # Foreign keys
    for fk in table.foreign_keys:
        lines.append(f"  → FK: {table.name}.{fk.column} → {fk.referred_table}.{fk.referred_column}")

    return "\n".join(lines)


def get_relevant_tables(
    schema: SchemaMap,
    user_question: str,
    max_tables: int = 20,
) -> list[TableInfo]:
    """Heuristically select the most relevant tables for a user question.

    Simple keyword matching — in production you might use embeddings.
    Falls back to all tables if none match.
    """
    question_lower = user_question.lower()
    scored: list[tuple[int, TableInfo]] = []

    for table in schema.tables:
        score = 0
        # Table name match
        if table.name.lower() in question_lower:
            score += 10
        # Singular form match (customers -> customer)
        if table.name.lower().rstrip("s") in question_lower:
            score += 5
        # Column name matches
        for col in table.columns:
            if col.name.lower() in question_lower:
                score += 3
        # FK-connected tables get a bonus if the related table matched
        for fk in table.foreign_keys:
            if fk.referred_table.lower() in question_lower:
                score += 4

        scored.append((score, table))

    # Sort by score descending
    scored.sort(key=lambda x: x[0], reverse=True)

    # If nothing matched, return all tables (up to max)
    if scored[0][0] == 0:
        return schema.tables[:max_tables]

    # Return tables with positive scores + their FK-connected tables
    relevant = [t for score, t in scored if score > 0]

    # Add FK-referenced tables that might not have scored
    referenced_names = set()
    for t in relevant:
        for fk in t.foreign_keys:
            referenced_names.add(fk.referred_table)

    for t in schema.tables:
        if t.name in referenced_names and t not in relevant:
            relevant.append(t)

    return relevant[:max_tables]
