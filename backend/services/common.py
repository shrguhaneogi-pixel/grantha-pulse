import asyncio
import time
import uuid
from collections.abc import Awaitable, Callable
from typing import Any

import httpx
from fastapi import HTTPException
from pydantic_settings import BaseSettings, SettingsConfigDict
from sarvamai import AsyncSarvamAI
from sarvamai.errors import TooManyRequestsError


class Settings(BaseSettings):
    sarvam_api_key: str | None = None
    frontend_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


def get_settings() -> Settings:
    return Settings()


def require_api_key() -> str:
    api_key = get_settings().sarvam_api_key
    if not api_key or not api_key.strip():
        raise HTTPException(
            status_code=503,
            detail="SARVAM_API_KEY is not configured. Add it to the backend environment to use Sarvam services.",
        )
    return api_key.strip()


async def call_with_retry(
    operation: Callable[[], Awaitable[Any]],
    *,
    retries: int = 3,
    base_delay: float = 0.25,
) -> Any:
    for attempt in range(retries):
        try:
            return await operation()
        except TooManyRequestsError:
            if attempt == retries - 1:
                raise
            await asyncio.sleep(base_delay * (2**attempt))
    raise RuntimeError("Sarvam request retry loop exited unexpectedly")


def _field(value: Any, name: str, default: Any = None) -> Any:
    if isinstance(value, dict):
        return value.get(name, default)
    return getattr(value, name, default)


def _response_request_id(response: Any) -> str:
    return str(_field(response, "request_id") or _field(response, "id") or uuid.uuid4())


async def call_sarvam(
    *,
    product: str,
    model: str,
    language: str,
    operation: Callable[[AsyncSarvamAI], Awaitable[Any]],
) -> tuple[Any, dict[str, Any]]:
    api_key = require_api_key()
    started_at = time.perf_counter()
    async with httpx.AsyncClient(timeout=60) as transport:
        client = AsyncSarvamAI(api_subscription_key=api_key, httpx_client=transport)
        response = await call_with_retry(lambda: operation(client))
    telemetry = {
        "product": product,
        "model": model,
        "latency_ms": round((time.perf_counter() - started_at) * 1000),
        "language": language,
        "request_id": _response_request_id(response),
        "status": "success",
    }
    return response, telemetry
