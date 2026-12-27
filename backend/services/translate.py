from typing import Any

from backend.services.common import call_sarvam

MODEL = "mayura:v1"
SUPPORTED_LANGUAGES = {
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
}
SARVAM_LANGUAGE_CODES = {"or-IN": "od-IN"}


def _field(value: Any, name: str, default: Any = None) -> Any:
    if isinstance(value, dict):
        return value.get(name, default)
    return getattr(value, name, default)


async def translate_text(
    text: str,
    source_language: str,
    target_language: str,
    transliteration: bool,
) -> tuple[str, dict[str, Any]]:
    options: dict[str, Any] = {
        "input": text,
        "source_language_code": SARVAM_LANGUAGE_CODES.get(source_language, source_language),
        "target_language_code": SARVAM_LANGUAGE_CODES.get(target_language, target_language),
        "model": MODEL,
    }
    if transliteration:
        options["output_script"] = "roman"
    response, telemetry = await call_sarvam(
        product="mayura",
        model=MODEL,
        language=target_language,
        operation=lambda client: client.text.translate(**options),
    )
    translated_text = _field(response, "translated_text")
    if not isinstance(translated_text, str) or not translated_text:
        raise ValueError("Sarvam returned an empty translation.")
    return translated_text, telemetry
