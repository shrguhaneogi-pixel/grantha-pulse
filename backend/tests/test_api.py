import asyncio
import base64
import json
from types import SimpleNamespace
from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from backend.main import app
from backend.services import common

client = TestClient(app)


def test_health_and_samples(monkeypatch):
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["sarvam_api_key_configured"] is False
    assert {product["product"] for product in health.json()["products"]} == {
        "sarvam-105b",
        "mayura",
        "bulbul",
    }
    samples = client.get("/api/samples")
    assert samples.status_code == 200
    assert len(samples.json()) == 3
    assert all(sample["text"] for sample in samples.json())
    pdf = client.get(samples.json()[0]["pdf"])
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF-")


def test_sarvam_endpoints_require_api_key(monkeypatch):
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)

    response = client.post(
        "/api/chapters/study-guide",
        json={"text": "A chapter"},
    )
    assert response.status_code == 503
    assert "SARVAM_API_KEY is not configured" in response.json()["detail"]
    assert client.post(
        "/api/translate",
        json={"text": "A chapter", "target_language": "hi-IN"},
    ).status_code == 503
    assert client.post(
        "/api/tts",
        json={"text": "A chapter", "language": "hi-IN"},
    ).status_code == 503


def test_study_guide_routes_to_sarvam_and_returns_telemetry(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "test-key")
    guide = {"questions": ["Recall?"], "takeaways": ["A lesson"], "summary": ["One", "Two", "Three"]}
    response = SimpleNamespace(
        id="request-123",
        choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(guide)))],
    )
    completions = AsyncMock(return_value=response)
    client_stub = SimpleNamespace(chat=SimpleNamespace(completions=completions))
    transport_stub = AsyncMock()

    class ClientContext:
        async def __aenter__(self):
            return transport_stub

        async def __aexit__(self, *args):
            return None

    monkeypatch.setattr(common.httpx, "AsyncClient", lambda **kwargs: ClientContext())
    monkeypatch.setattr(common, "AsyncSarvamAI", lambda **kwargs: client_stub)

    result = client.post(
        "/api/chapters/study-guide",
        json={"text": "The chapter.", "language": "hi-IN"},
    )
    assert result.status_code == 200
    assert result.json()["summary"] == guide["summary"]
    telemetry = result.json()["telemetry"]
    assert set(telemetry) == {
        "product",
        "model",
        "latency_ms",
        "language",
        "request_id",
        "status",
    }
    assert telemetry["product"] == "sarvam-105b"
    assert telemetry["model"] == "sarvam-105b"
    assert telemetry["latency_ms"] >= 0
    assert telemetry["language"] == "hi-IN"
    assert telemetry["request_id"] == "request-123"
    assert telemetry["status"] == "success"
    assert completions.await_args.kwargs["max_tokens"] >= 8192
    assert completions.await_args.kwargs["model"] == "sarvam-105b"


def test_translation_maps_odia_and_transliteration(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "test-key")
    translate = AsyncMock(return_value={"translated_text": "namaste", "request_id": "translate-123"})
    client_stub = SimpleNamespace(text=SimpleNamespace(translate=translate))

    class ClientContext:
        async def __aenter__(self):
            return object()

        async def __aexit__(self, *args):
            return None

    monkeypatch.setattr(common.httpx, "AsyncClient", lambda **kwargs: ClientContext())
    monkeypatch.setattr(common, "AsyncSarvamAI", lambda **kwargs: client_stub)

    response = client.post(
        "/api/translate",
        json={
            "text": "Hello",
            "source_language": "en-IN",
            "target_language": "or-IN",
            "transliteration": True,
        },
    )
    assert response.status_code == 200
    assert response.json()["translated_text"] == "namaste"
    assert translate.await_args.kwargs["target_language_code"] == "od-IN"
    assert translate.await_args.kwargs["output_script"] == "roman"
    assert response.json()["telemetry"]["product"] == "mayura"


def test_tts_decodes_and_returns_wav_base64(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "test-key")
    wav_bytes = b"RIFFsample-wav"
    convert = AsyncMock(
        return_value={"audios": [base64.b64encode(wav_bytes).decode()], "request_id": "audio-123"}
    )
    client_stub = SimpleNamespace(text_to_speech=SimpleNamespace(convert=convert))

    class ClientContext:
        async def __aenter__(self):
            return object()

        async def __aexit__(self, *args):
            return None

    monkeypatch.setattr(common.httpx, "AsyncClient", lambda **kwargs: ClientContext())
    monkeypatch.setattr(common, "AsyncSarvamAI", lambda **kwargs: client_stub)

    response = client.post("/api/tts", json={"text": "Read aloud.", "language": "or-IN"})
    assert response.status_code == 200
    assert response.json()["content_type"] == "audio/wav"
    assert base64.b64decode(response.json()["audio_base64"]) == wav_bytes
    assert convert.await_args.kwargs["model"] == "bulbul:v4-flash"
    assert convert.await_args.kwargs["language_code"] == "od-IN"


def test_translation_retries_rate_limit_with_exponential_backoff(monkeypatch):
    class RateLimitError(Exception):
        pass

    monkeypatch.setattr(common, "TooManyRequestsError", RateLimitError)
    sleeps = []

    async def sleep(delay):
        sleeps.append(delay)

    monkeypatch.setattr(common.asyncio, "sleep", sleep)
    results = iter((RateLimitError(), RateLimitError(), "ok"))
    attempts = 0

    async def operation():
        nonlocal attempts
        attempts += 1
        result = next(results)
        if isinstance(result, Exception):
            raise result
        return result

    from backend.services.common import call_with_retry

    assert asyncio.run(call_with_retry(operation)) == "ok"
    assert attempts == 3
    assert sleeps == [0.25, 0.5]


def test_payload_validation_rejects_invalid_language():
    response = client.post(
        "/api/translate",
        json={"text": "Hello", "target_language": "fr-FR"},
    )
    assert response.status_code == 422
