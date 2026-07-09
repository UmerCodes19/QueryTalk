"""Pydantic settings for QueryTalk backend configuration."""

from __future__ import annotations

import os
from enum import Enum
from pathlib import Path
from typing import Optional

from pydantic import Field
from pydantic_settings import BaseSettings


class LLMProvider(str, Enum):
    OLLAMA = "ollama"
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    GEMINI = "gemini"


class Settings(BaseSettings):
    """Application settings, loaded from environment variables / .env file."""

    # ── LLM Configuration ──────────────────────────────────────────────
    llm_provider: LLMProvider = Field(
        default=LLMProvider.OLLAMA,
        description="Active LLM provider",
    )

    # Ollama
    ollama_host: str = Field(
        default="http://localhost:11434",
        description="Ollama server base URL",
    )
    ollama_model: str = Field(
        default="qwen2.5:7b",
        description="Ollama model name to use",
    )

    # OpenAI
    openai_api_key: Optional[str] = Field(default=None)
    openai_model: str = Field(default="gpt-4o-mini")

    # Anthropic
    anthropic_api_key: Optional[str] = Field(default=None)
    anthropic_model: str = Field(default="claude-sonnet-4-20250514")

    # Gemini
    gemini_api_key: Optional[str] = Field(default=None)
    gemini_model: str = Field(default="gemini-2.0-flash")

    # ── Query Safety ───────────────────────────────────────────────────
    query_timeout_seconds: int = Field(default=10, ge=1, le=60)
    query_row_limit: int = Field(default=1000, ge=1, le=10000)

    # ── Server ─────────────────────────────────────────────────────────
    backend_host: str = Field(default="0.0.0.0")
    backend_port: int = Field(default=8000)
    cors_origins: str = Field(
        default="http://localhost:5173,http://localhost:3000",
        description="Comma-separated list of allowed CORS origins",
    )

    # ── Data ───────────────────────────────────────────────────────────
    data_dir: str = Field(
        default=str(Path(__file__).parent / "data"),
        description="Directory for demo DB and uploaded files",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


# Singleton – importable from anywhere
_settings: Settings | None = None


def get_settings() -> Settings:
    global _settings
    if _settings is None:
        _settings = Settings()
    return _settings


def update_settings(**overrides: object) -> Settings:
    """Re-create settings with runtime overrides (e.g. from the settings UI)."""
    global _settings
    current = get_settings().model_dump()
    current.update(overrides)
    _settings = Settings(**current)
    return _settings
