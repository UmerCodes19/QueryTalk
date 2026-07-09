"""Ollama LLM provider — local inference via Ollama's REST API."""

from __future__ import annotations

import httpx

from .base import LLMProviderBase


class OllamaProvider(LLMProviderBase):
    """Connects to a local Ollama instance at the configured host."""

    provider_name = "ollama"

    def __init__(self, host: str = "http://localhost:11434", model: str = "qwen2.5:7b"):
        self.host = host.rstrip("/")
        self.model = model
        self._timeout = httpx.Timeout(120.0, connect=10.0)

    async def generate(self, prompt: str, system: str = "") -> str:
        """Call Ollama's /api/generate endpoint (non-streaming)."""
        payload: dict = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.1,  # Low temp for deterministic SQL
                "num_predict": 2048,
            },
        }
        if system:
            payload["system"] = system

        async with httpx.AsyncClient(timeout=self._timeout) as client:
            resp = await client.post(f"{self.host}/api/generate", json=payload)
            resp.raise_for_status()
            data = resp.json()
            return data.get("response", "")

    async def health_check(self) -> bool:
        """Check if Ollama is running by hitting the root endpoint."""
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(5.0)) as client:
                resp = await client.get(f"{self.host}/")
                return resp.status_code == 200
        except (httpx.ConnectError, httpx.TimeoutException):
            return False

    async def list_models(self) -> list[str]:
        """List locally available models."""
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(5.0)) as client:
                resp = await client.get(f"{self.host}/api/tags")
                resp.raise_for_status()
                data = resp.json()
                return [m["name"] for m in data.get("models", [])]
        except (httpx.ConnectError, httpx.TimeoutException, httpx.HTTPStatusError):
            return []
