"""Google Gemini LLM provider — cloud inference via the Generative Language API."""

from __future__ import annotations

import httpx

from .base import LLMProviderBase


class GeminiProvider(LLMProviderBase):
    """Connects to Google's Gemini API using a user-supplied API key."""

    provider_name = "gemini"
    _BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"

    def __init__(self, api_key: str, model: str = "gemini-2.0-flash"):
        if not api_key:
            raise ValueError("Gemini API key is required")
        self.api_key = api_key
        self.model = model
        self._timeout = httpx.Timeout(60.0, connect=10.0)

    async def generate(self, prompt: str, system: str = "") -> str:
        url = f"{self._BASE_URL}/{self.model}:generateContent?key={self.api_key}"

        contents: list[dict] = []
        if system:
            contents.append({
                "role": "user",
                "parts": [{"text": f"[System Instructions]\n{system}"}],
            })
            contents.append({
                "role": "model",
                "parts": [{"text": "Understood. I will follow these instructions."}],
            })

        contents.append({
            "role": "user",
            "parts": [{"text": prompt}],
        })

        payload = {
            "contents": contents,
            "generationConfig": {
                "temperature": 0.1,
                "maxOutputTokens": 2048,
            },
        }

        async with httpx.AsyncClient(timeout=self._timeout) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                return "".join(p.get("text", "") for p in parts)
            return ""

    async def health_check(self) -> bool:
        """Verify the API key by listing models."""
        try:
            url = f"{self._BASE_URL}?key={self.api_key}"
            async with httpx.AsyncClient(timeout=httpx.Timeout(10.0)) as client:
                resp = await client.get(url)
                return resp.status_code == 200
        except (httpx.ConnectError, httpx.TimeoutException):
            return False
