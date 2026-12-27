import base64
import binascii
from typing import Any

from backend.services.common import call_sarvam
from backend.services.translate import SARVAM_LANGUAGE_CODES

MODEL = "bulbul:v4-flash"


def _field(value: Any, name: str, default: Any = None) -> Any:
    if isinstance(value, dict):
        return value.get(name, default)
    return getattr(value, name, default)


async def synthesize_speech(text: str, language: str) -> tuple[dict[str, Any], dict[str, Any]]:
    response, telemetry = await call_sarvam(
        product="bulbul",
        model=MODEL,
        language=language,
        operation=lambda client: client.text_to_speech.convert(
            text=text,
            language_code=SARVAM_LANGUAGE_CODES.get(language, language),
            model=MODEL,
            output_audio_codec="wav",
        ),
    )
    audios = _field(response, "audios", [])
    if not audios or not isinstance(audios[0], str):
        raise ValueError("Sarvam returned no audio.")
    try:
        audio_bytes = base64.b64decode(audios[0], validate=True)
    except (binascii.Error, ValueError) as error:
        raise ValueError("Sarvam returned invalid base64 audio.") from error
    if not audio_bytes:
        raise ValueError("Sarvam returned empty audio.")
    return {
        "audio_base64": base64.b64encode(audio_bytes).decode("ascii"),
        "content_type": "audio/wav",
        "size_bytes": len(audio_bytes),
    }, telemetry
