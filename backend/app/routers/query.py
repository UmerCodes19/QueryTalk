"""Query generation and execution endpoints."""

from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    QueryExecuteRequest,
    QueryGenerateRequest,
    QueryGenerateResponse,
    QueryHistoryEntry,
)
from app.services.query_engine import get_query_engine
from app.services.sql_validator import validate_sql, ValidationResult

router = APIRouter(prefix="/api/query", tags=["query"])


@router.post("/generate", response_model=QueryGenerateResponse)
async def generate_query(request: QueryGenerateRequest):
    """Convert a natural language question into SQL + explanation.

    Does NOT execute the query — the user must review and confirm.
    """
    engine = get_query_engine()
    try:
        result = await engine.generate(request.question)
        return result
    except RuntimeError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate SQL: {str(e)}",
        )


@router.post("/process", response_model=QueryHistoryEntry)
async def process_query(request: QueryGenerateRequest):
    """NL question -> SQL generate -> Safe execute -> Summarize answer directly."""
    engine = get_query_engine()
    try:
        entry = await engine.process_question(request.question)
        return entry
    except RuntimeError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process query pipeline: {str(e)}",
        )


@router.post("/execute", response_model=QueryHistoryEntry)
async def execute_query(request: QueryExecuteRequest):
    """Execute a validated SQL query after user confirmation.

    Requires `confirmed: true` for execution.
    """
    if not request.confirmed:
        raise HTTPException(
            status_code=400,
            detail="You must confirm execution by setting confirmed=true. "
            "Review the SQL carefully before running it.",
        )

    engine = get_query_engine()
    try:
        entry = await engine.execute(request.sql, question=request.question or "")
        if entry.error:
            raise HTTPException(status_code=400, detail=entry.error)
        return entry
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Execution failed: {str(e)}")


@router.post("/validate")
async def validate_query(request: QueryExecuteRequest):
    """Validate SQL without executing it. Useful for user-edited SQL."""
    result: ValidationResult = validate_sql(request.sql)
    return {
        "is_valid": result.is_valid,
        "error_message": result.error_message,
        "sanitized_sql": result.sanitized_sql,
        "warnings": result.warnings,
    }


@router.get("/history", response_model=list[QueryHistoryEntry])
async def get_history():
    """Get the query history for the current session."""
    engine = get_query_engine()
    return engine.get_history()


@router.delete("/history")
async def clear_history():
    """Clear the query history."""
    engine = get_query_engine()
    engine.clear_history()
    return {"status": "cleared"}
