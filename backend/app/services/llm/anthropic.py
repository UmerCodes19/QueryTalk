"""Anthropic LLM provider — cloud inference via the Anthropic Messages API."""

from __future__ import annotations

import httpx

from .base import LLMProviderBase


class AnthropicProvider(LLMProviderBase):
    """Connects to Anthropic's API using a user-supplied API key."""

    provider_name = "anthropic"
    _BASE_URL = "https://api.anthropic.com/v1/messages"

    def __init__(self, api_key: str, model: str = "claude-sonnet-4-20250514"):
        if not api_key:
            raise ValueError("Anthropic API key is required")
        self.api_key = api_key
        self.model = model
        self._timeout = httpx.Timeout(60.0, connect=10.0)

    async def generate(self, prompt: str, system: str = "") -> str:
        payload: dict = {
            "model": self.model,
            "max_tokens": 2048,
            "messages": [{"role": "user", "content": prompt}],
        }
        if system:
            payload["system"] = system

        headers = {
            "x-api-key": self.api_key,
            "content-type": "application/json",
            "anthropic-version": "2023-06-01",
        }

        async with httpx.AsyncClient(timeout=self._timeout) as client:
            resp = await client.post(self._BASE_URL, json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
            # Anthropic returns content as a list of blocks
            content_blocks = data.get("content", [])
            return "".join(
                block["text"] for block in content_blocks if block.get("type") == "text"
            )

    async def health_check(self) -> bool:
        """Verify the API key by sending a minimal request."""
        try:
            headers = {
                "x-api-key": self.api_key,
                "content-type": "application/json",
                "anthropic-version": "2023-06-01",
            }
            payload = {
                "model": self.model,
                "max_tokens": 10,
                "messages": [{"role": "user", "content": "ping"}],
            }
            async with httpx.AsyncClient(timeout=httpx.Timeout(10.0)) as client:
                resp = await client.post(self._BASE_URL, json=payload, headers=headers)
                return resp.status_code == 200
        except (httpx.ConnectError, httpx.TimeoutException):
            return False
