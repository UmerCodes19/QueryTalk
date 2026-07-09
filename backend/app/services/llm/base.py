"""Abstract base class for all LLM providers.

Every provider must implement `generate()` and `health_check()`.
The `generate_sql()` convenience wrapper is shared by all providers.
"""

from __future__ import annotations

import abc
from dataclasses import dataclass


@dataclass
class LLMResponse:
    """Structured response from an LLM provider."""

    explanation: str
    sql: str
    raw_text: str


class LLMProviderBase(abc.ABC):
    """Abstract interface that every LLM adapter must implement."""

    provider_name: str = "base"

    @abc.abstractmethod
    async def generate(self, prompt: str, system: str = "") -> str:
        """Send a prompt to the model and return the raw text response."""
        ...

    @abc.abstractmethod
    async def health_check(self) -> bool:
        """Return True if the provider is reachable and ready."""
        ...

    # ── Shared helper ──────────────────────────────────────────────────

    async def generate_sql(self, user_question: str, schema_context: str) -> LLMResponse:
        """High-level convenience: question + schema → structured LLMResponse.

        The system prompt instructs the model to output a specific format
        so we can reliably extract the SQL and explanation.
        """
        system_prompt = self._build_system_prompt(schema_context)
        raw = await self.generate(prompt=user_question, system=system_prompt)
        return self._parse_response(raw)

    # ── Prompt engineering ─────────────────────────────────────────────

    @staticmethod
    def _build_system_prompt(schema_context: str) -> str:
        return f"""You are QueryTalk, an expert SQL assistant. Your job is to convert
natural-language questions into safe, read-only SQL SELECT queries.

DATABASE SCHEMA:
{schema_context}

RULES (non-negotiable):
1. ONLY generate SELECT statements. Never INSERT, UPDATE, DELETE, DROP, ALTER,
   TRUNCATE, CREATE, GRANT, REVOKE, or any data-modifying operation.
2. If the user asks you to modify data, REFUSE and explain why.
3. Use only tables and columns that exist in the schema above.
4. Use standard SQL that works across SQLite, PostgreSQL, and MySQL where possible.
5. Limit results to 1000 rows unless the user specifies otherwise.

RESPONSE FORMAT (follow exactly):
EXPLANATION:
<Brief plain-English explanation of your reasoning and what the query does>

SQL:
<The SQL query — nothing else, no markdown fences>

If you cannot or should not answer, respond with:
EXPLANATION:
<Why you are refusing>

SQL:
REFUSED"""

    @staticmethod
    def _parse_response(raw: str) -> LLMResponse:
        """Parse the structured EXPLANATION / SQL response format."""
        explanation = ""
        sql = ""

        raw_stripped = raw.strip()

        # Try structured format first
        if "EXPLANATION:" in raw_stripped and "SQL:" in raw_stripped:
            parts = raw_stripped.split("SQL:", 1)
            explanation_part = parts[0]
            sql_part = parts[1] if len(parts) > 1 else ""

            # Extract explanation text
            explanation = explanation_part.replace("EXPLANATION:", "").strip()

            # Extract SQL – remove markdown fences if the model added them
            sql = sql_part.strip()
            if sql.startswith("```"):
                lines = sql.split("\n")
                # Remove first and last fence lines
                lines = [l for l in lines if not l.strip().startswith("```")]
                sql = "\n".join(lines).strip()
        else:
            # Fallback: try to find SQL in code fences
            import re

            fence_match = re.search(r"```(?:sql)?\s*\n(.*?)\n```", raw_stripped, re.DOTALL)
            if fence_match:
                sql = fence_match.group(1).strip()
                explanation = raw_stripped[: fence_match.start()].strip()
            else:
                # Last resort: treat entire response as SQL
                sql = raw_stripped
                explanation = "The model did not provide a separate explanation."

        return LLMResponse(explanation=explanation, sql=sql, raw_text=raw_stripped)
