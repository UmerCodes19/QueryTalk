"""LLM settings endpoints."""

from fastapi import APIRouter, HTTPException

from app.config import LLMProvider, get_settings, update_settings
from app.models.schemas import LLMSettingsResponse, LLMSettingsUpdate, LLMTestResult
from app.services.llm import get_llm_provider

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("/llm", response_model=LLMSettingsResponse)
async def get_llm_settings():
    """Get current LLM configuration (without exposing full API keys)."""
    s = get_settings()
    model = ""
    has_key = False

    match s.llm_provider:
        case LLMProvider.OLLAMA:
            model = s.ollama_model
        case LLMProvider.OPENAI:
            model = s.openai_model
            has_key = bool(s.openai_api_key)
        case LLMProvider.ANTHROPIC:
            model = s.anthropic_model
            has_key = bool(s.anthropic_api_key)
        case LLMProvider.GEMINI:
            model = s.gemini_model
            has_key = bool(s.gemini_api_key)

    return LLMSettingsResponse(
        provider=s.llm_provider.value,
        model=model,
        ollama_host=s.ollama_host if s.llm_provider == LLMProvider.OLLAMA else None,
        has_api_key=has_key,
    )


@router.put("/llm", response_model=LLMSettingsResponse)
async def update_llm_settings(request: LLMSettingsUpdate):
    """Update LLM configuration at runtime."""
    overrides: dict = {"llm_provider": request.provider}

    match request.provider:
        case "ollama":
            if request.model:
                overrides["ollama_model"] = request.model
            if request.ollama_host:
                overrides["ollama_host"] = request.ollama_host
        case "openai":
            if request.model:
                overrides["openai_model"] = request.model
            if request.api_key:
                overrides["openai_api_key"] = request.api_key
        case "anthropic":
            if request.model:
                overrides["anthropic_model"] = request.model
            if request.api_key:
                overrides["anthropic_api_key"] = request.api_key
        case "gemini":
            if request.model:
                overrides["gemini_model"] = request.model
            if request.api_key:
                overrides["gemini_api_key"] = request.api_key
        case _:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown provider: {request.provider}. "
                f"Choose from: ollama, openai, anthropic, gemini",
            )

    try:
        update_settings(**overrides)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    return await get_llm_settings()


@router.post("/llm/test", response_model=LLMTestResult)
async def test_llm_connection():
    """Test the current LLM provider connection."""
    s = get_settings()
    try:
        provider = get_llm_provider(s)
        ok = await provider.health_check()
        if ok:
            return LLMTestResult(
                success=True,
                message=f"Successfully connected to {s.llm_provider.value} "
                f"(model: {provider.model if hasattr(provider, 'model') else 'N/A'})",
                provider=s.llm_provider.value,
            )
        else:
            return LLMTestResult(
                success=False,
                message=f"Could not reach {s.llm_provider.value}. "
                f"Please check your configuration.",
                provider=s.llm_provider.value,
            )
    except ValueError as e:
        return LLMTestResult(
            success=False,
            message=str(e),
            provider=s.llm_provider.value,
        )
    except Exception as e:
        return LLMTestResult(
            success=False,
            message=f"Connection test failed: {str(e)}",
            provider=s.llm_provider.value,
        )
