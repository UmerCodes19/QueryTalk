"""Query Engine — the orchestration layer.

Pipeline: user question → LLM prompt → SQL generation → validation → execution.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from app.models.schemas import QueryGenerateResponse, QueryHistoryEntry, QueryResult
from app.services.db_manager import get_db_manager
from app.services.llm import get_llm_provider
from app.services.schema_mapper import get_relevant_tables, schema_to_prompt_context
from app.services.sql_validator import check_user_intent_safety, validate_sql


class QueryEngine:
    """Orchestrates the full NL → SQL → results pipeline."""

    def __init__(self):
        self.history: list[QueryHistoryEntry] = []

    async def generate(self, question: str) -> QueryGenerateResponse:
        """Generate SQL from a natural language question (without executing).

        Returns the SQL + explanation for user review before execution.
        """
        # Step 1: Pre-check user intent
        intent_warning = check_user_intent_safety(question)
        if intent_warning:
            return QueryGenerateResponse(
                question=question,
                explanation=intent_warning,
                sql="REFUSED",
                is_refused=True,
                refusal_reason=intent_warning,
            )

        # Step 2: Get schema context
        db = get_db_manager()
        if not db.is_connected or not db.schema:
            raise RuntimeError(
                "No database connected. Please connect a database first."
            )

        relevant_tables = get_relevant_tables(db.schema, question)
        from app.models.schemas import SchemaMap

        focused_schema = SchemaMap(
            tables=relevant_tables,
            database_name=db.schema.database_name,
            database_type=db.schema.database_type,
        )
        schema_context = schema_to_prompt_context(focused_schema)

        # Step 3: Call LLM
        provider = get_llm_provider()
        llm_response = await provider.generate_sql(question, schema_context)

        # Step 4: Check if LLM refused
        if llm_response.sql.strip().upper() == "REFUSED":
            return QueryGenerateResponse(
                question=question,
                explanation=llm_response.explanation,
                sql="REFUSED",
                is_refused=True,
                refusal_reason=llm_response.explanation,
            )

        # Step 5: Validate the generated SQL
        validation = validate_sql(llm_response.sql)
        if not validation.is_valid:
            return QueryGenerateResponse(
                question=question,
                explanation=(
                    f"The AI generated unsafe SQL that was blocked: "
                    f"{validation.error_message}\n\n"
                    f"Original explanation: {llm_response.explanation}"
                ),
                sql=llm_response.sql,
                is_refused=True,
                refusal_reason=validation.error_message,
            )

        return QueryGenerateResponse(
            question=question,
            explanation=llm_response.explanation,
            sql=validation.sanitized_sql or llm_response.sql,
        )

    async def execute(self, sql: str, question: str = "") -> QueryHistoryEntry:
        """Validate and execute SQL, returning a history entry."""
        entry_id = uuid.uuid4().hex[:12]

        # Validate again (user might have edited the SQL)
        validation = validate_sql(sql)
        if not validation.is_valid:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation="",
                sql=sql,
                error=validation.error_message,
                timestamp=datetime.now(),
            )
            self.history.append(entry)
            return entry

        # Execute
        db = get_db_manager()
        if not db.is_connected:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation="",
                sql=sql,
                error="No database connected.",
                timestamp=datetime.now(),
            )
            self.history.append(entry)
            return entry

        try:
            result = await db.execute_query(validation.sanitized_sql or sql)
            # Explain the results in plain English
            answer_explanation = await self.explain_result(
                question or "Summarize the database results", 
                validation.sanitized_sql or sql, 
                result
            )
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation="",
                sql=validation.sanitized_sql or sql,
                result=result,
                answer_explanation=answer_explanation,
                timestamp=datetime.now(),
            )
        except TimeoutError as e:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation="",
                sql=sql,
                error=str(e),
                timestamp=datetime.now(),
            )
        except Exception as e:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation="",
                sql=sql,
                error=f"Execution error: {str(e)}",
                timestamp=datetime.now(),
            )

        self.history.append(entry)
        return entry

    async def explain_result(self, question: str, sql: str, result: QueryResult) -> str:
        """Use the LLM to summarize the database query results into clear data insights."""
        truncated_rows = result.rows[:15]
        prompt = f"""You are QueryTalk, an expert data analyst.
The user asked this question: "{question}"
We ran this SQL query to get the answer:
{sql}

Here are the results returned by the database:
Columns: {result.columns}
Rows (first 15 shown):
{truncated_rows}

Please write a concise, plain-English summary (2-3 sentences max) answering the user's question directly based on these database results. State the facts clearly. Do not talk about SQL, tables, columns, or database jargon. Keep it focused purely on the business answer."""

        provider = get_llm_provider()
        try:
            return await provider.generate(prompt=prompt, system="You summarize SQL results into concise business answers.")
        except Exception as e:
            return f"Unable to generate response summary: {str(e)}"

    async def process_question(self, question: str, bypass_confirm: bool = False) -> QueryHistoryEntry:
        """Full pipeline: NL -> SQL -> Validate -> (Auto)Execute -> Explain Result."""
        entry_id = uuid.uuid4().hex[:12]
        
        # 1. Pre-check intent
        intent_warning = check_user_intent_safety(question)
        if intent_warning:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation=intent_warning,
                sql="REFUSED",
                error=intent_warning,
                timestamp=datetime.now(),
            )
            self.history.append(entry)
            return entry

        # 2. Get database & schema
        db = get_db_manager()
        if not db.is_connected or not db.schema:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation="",
                sql="",
                error="No database connected. Please connect a database first.",
                timestamp=datetime.now(),
            )
            self.history.append(entry)
            return entry

        # 3. Generate SQL from NL
        relevant_tables = get_relevant_tables(db.schema, question)
        from app.models.schemas import SchemaMap
        focused_schema = SchemaMap(
            tables=relevant_tables,
            database_name=db.schema.database_name,
            database_type=db.schema.database_type,
        )
        schema_context = schema_to_prompt_context(focused_schema)
        
        provider = get_llm_provider()
        try:
            llm_response = await provider.generate_sql(question, schema_context)
        except Exception as e:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation="",
                sql="",
                error=f"LLM Generation failed: {str(e)}",
                timestamp=datetime.now(),
            )
            self.history.append(entry)
            return entry

        # Check if LLM refused
        if llm_response.sql.strip().upper() == "REFUSED":
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation=llm_response.explanation,
                sql="REFUSED",
                error=llm_response.explanation,
                timestamp=datetime.now(),
            )
            self.history.append(entry)
            return entry

        # 4. Validate SQL
        validation = validate_sql(llm_response.sql)
        if not validation.is_valid:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation=llm_response.explanation,
                sql=llm_response.sql,
                error=f"Unsafe SQL blocked: {validation.error_message}",
                timestamp=datetime.now(),
            )
            self.history.append(entry)
            return entry

        # 5. Check if confirmation is needed (production connections)
        is_production = False
        if db.db_type in ("postgres", "mysql") and db._engine:
            host = getattr(db._engine.url, "host", "") or ""
            is_production = not ("localhost" in host or "127.0.0.1" in host or not host)

        if is_production and not bypass_confirm:
            # We must return and ask for confirmation on production
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation=llm_response.explanation,
                sql=validation.sanitized_sql or llm_response.sql,
                error="CONFIRMATION_REQUIRED",  # Special UI signal
                timestamp=datetime.now(),
            )
            self.history.append(entry)
            return entry

        # 6. Execute SQL & Explain result
        try:
            result = await db.execute_query(validation.sanitized_sql or llm_response.sql)
            answer_explanation = await self.explain_result(
                question, validation.sanitized_sql or llm_response.sql, result
            )
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation=llm_response.explanation,
                sql=validation.sanitized_sql or llm_response.sql,
                result=result,
                answer_explanation=answer_explanation,
                timestamp=datetime.now(),
            )
        except Exception as e:
            entry = QueryHistoryEntry(
                id=entry_id,
                question=question,
                explanation=llm_response.explanation,
                sql=validation.sanitized_sql or llm_response.sql,
                error=str(e),
                timestamp=datetime.now(),
            )

        self.history.append(entry)
        return entry

    def get_history(self) -> list[QueryHistoryEntry]:
        return list(reversed(self.history))

    def clear_history(self):
        self.history.clear()


# ── Module-level singleton ─────────────────────────────────────────────
_engine: QueryEngine | None = None


def get_query_engine() -> QueryEngine:
    global _engine
    if _engine is None:
        _engine = QueryEngine()
    return _engine
