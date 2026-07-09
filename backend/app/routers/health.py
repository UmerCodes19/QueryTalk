"""Health check endpoints."""

from fastapi import APIRouter
import httpx

from app.config import get_settings
from app.models.schemas import HealthResponse
from app.services.db_manager import get_db_manager

router = APIRouter(prefix="/api/health", tags=["health"])


@router.get("", response_model=HealthResponse)
async def health_check():
    """Overall application health status."""
    settings = get_settings()
    db = get_db_manager()

    ollama_ok = await _check_ollama(settings.ollama_host)

    return HealthResponse(
        status="ok",
        ollama_available=ollama_ok,
        database_connected=db.is_connected,
        llm_provider=settings.llm_provider.value,
    )


@router.get("/ollama")
async def ollama_health():
    """Check if Ollama is running and list available models."""
    settings = get_settings()
    available = await _check_ollama(settings.ollama_host)

    models: list[str] = []
    if available:
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(5.0)) as client:
                resp = await client.get(f"{settings.ollama_host}/api/tags")
                if resp.status_code == 200:
                    data = resp.json()
                    models = [m["name"] for m in data.get("models", [])]
        except Exception:
            pass

    return {
        "available": available,
        "host": settings.ollama_host,
        "models": models,
    }


async def _check_ollama(host: str) -> bool:
    """Simple Ollama health check."""
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(3.0)) as client:
            resp = await client.get(f"{host}/")
            return resp.status_code == 200
    except Exception:
        return False
