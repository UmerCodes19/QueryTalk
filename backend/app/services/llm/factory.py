"""LLM provider factory — maps config to a concrete provider instance."""

from __future__ import annotations

from app.config import LLMProvider, Settings, get_settings

from .base import LLMProviderBase
from .ollama import OllamaProvider
from .openai import OpenAIProvider
from .anthropic import AnthropicProvider
from .gemini import GeminiProvider


def get_llm_provider(settings: Settings | None = None) -> LLMProviderBase:
    """Instantiate the correct LLM provider based on current settings.

    This is the single entry-point the rest of the app uses. Switching
    between local/cloud is purely a config change.
    """
    if settings is None:
        settings = get_settings()

    match settings.llm_provider:
        case LLMProvider.OLLAMA:
            return OllamaProvider(
                host=settings.ollama_host,
                model=settings.ollama_model,
            )
        case LLMProvider.OPENAI:
            if not settings.openai_api_key:
                raise ValueError(
                    "OpenAI provider selected but OPENAI_API_KEY is not set. "
                    "Add it in Settings or your .env file."
                )
            return OpenAIProvider(
                api_key=settings.openai_api_key,
                model=settings.openai_model,
            )
        case LLMProvider.ANTHROPIC:
            if not settings.anthropic_api_key:
                raise ValueError(
                    "Anthropic provider selected but ANTHROPIC_API_KEY is not set. "
                    "Add it in Settings or your .env file."
                )
            return AnthropicProvider(
                api_key=settings.anthropic_api_key,
                model=settings.anthropic_model,
            )
        case LLMProvider.GEMINI:
            if not settings.gemini_api_key:
                raise ValueError(
                    "Gemini provider selected but GEMINI_API_KEY is not set. "
                    "Add it in Settings or your .env file."
                )
            return GeminiProvider(
                api_key=settings.gemini_api_key,
                model=settings.gemini_model,
            )
        case _:
            raise ValueError(f"Unknown LLM provider: {settings.llm_provider}")
