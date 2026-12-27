import json
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from backend.services.common import get_settings
from backend.services.sarvam_llm import generate_study_guide
from backend.services.translate import SUPPORTED_LANGUAGES, translate_text
from backend.services.tts import synthesize_speech

Language = Literal[
    "en-IN",
    "hi-IN",
    "bn-IN",
    "ta-IN",
    "te-IN",
    "mr-IN",
    "gu-IN",
    "kn-IN",
    "ml-IN",
    "pa-IN",
    "or-IN",
]
SAMPLE_DIRECTORY = Path(__file__).resolve().parent.parent / "data" / "samples"
SAMPLE_PDFS = {
    "meditations": SAMPLE_DIRECTORY / "meditations.pdf",
    "panchatantra": SAMPLE_DIRECTORY / "panchatantra.pdf",
    "gitanjali": SAMPLE_DIRECTORY / "gitanjali.pdf",
}

app = FastAPI(title="GranthaPulse API", version="0.1.0")
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.frontend_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class StudyGuideRequest(BaseModel):
    text: str = Field(min_length=1, max_length=30000)
    language: Language = "en-IN"


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=30000)
    source_language: Language = "en-IN"
    target_language: Language
    transliteration: bool = False


class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
    language: Language


@app.get("/api/health")
async def health() -> dict[str, object]:
    api_key = get_settings().sarvam_api_key
    return {
        "status": "ok",
        "sarvam_api_key_configured": bool(api_key and api_key.strip()),
        "products": [
            {"product": "sarvam-105b", "model": "sarvam-105b", "wired": True},
            {"product": "mayura", "model": "mayura:v1", "wired": True},
            {"product": "bulbul", "model": "bulbul:v4-flash", "wired": True},
        ],
    }


@app.get("/api/samples")
async def samples() -> list[dict[str, str]]:
    return [
        json.loads(path.read_text(encoding="utf-8"))
        for path in sorted(SAMPLE_DIRECTORY.glob("*.json"))
    ]


@app.get("/api/samples/{sample_id}.pdf")
async def sample_pdf(sample_id: str) -> FileResponse:
    pdf_path = SAMPLE_PDFS.get(sample_id)
    if pdf_path is None or not pdf_path.is_file():
        raise HTTPException(status_code=404, detail="Sample PDF not found.")
    return FileResponse(pdf_path, media_type="application/pdf", filename=pdf_path.name)


@app.post("/api/chapters/study-guide")
async def study_guide(request: StudyGuideRequest) -> dict[str, object]:
    try:
        guide, telemetry = await generate_study_guide(request.text, request.language)
    except (TypeError, ValueError) as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    return {**guide, "telemetry": telemetry}


@app.post("/api/translate")
async def translate(request: TranslateRequest) -> dict[str, object]:
    if request.source_language not in SUPPORTED_LANGUAGES or request.target_language not in SUPPORTED_LANGUAGES:
        raise HTTPException(status_code=422, detail="Unsupported language code.")
    try:
        translated_text, telemetry = await translate_text(
            request.text,
            request.source_language,
            request.target_language,
            request.transliteration,
        )
    except ValueError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    return {"translated_text": translated_text, "telemetry": telemetry}


@app.post("/api/tts")
async def tts(request: TTSRequest) -> dict[str, object]:
    try:
        audio, telemetry = await synthesize_speech(request.text, request.language)
    except ValueError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    return {**audio, "telemetry": telemetry}
