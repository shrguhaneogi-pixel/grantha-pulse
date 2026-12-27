import json
from typing import Any

from backend.services.common import call_sarvam

MODEL = "sarvam-105b"


def _field(value: Any, name: str, default: Any = None) -> Any:
    if isinstance(value, dict):
        return value.get(name, default)
    return getattr(value, name, default)


async def generate_study_guide(text: str, language: str) -> tuple[dict[str, Any], dict[str, Any]]:
    language_name = {
        "en-IN": "English",
        "hi-IN": "Hindi",
        "bn-IN": "Bengali",
        "ta-IN": "Tamil",
        "te-IN": "Telugu",
        "mr-IN": "Marathi",
        "gu-IN": "Gujarati",
        "kn-IN": "Kannada",
        "ml-IN": "Malayalam",
        "pa-IN": "Punjabi",
        "or-IN": "Odia",
    }[language]
    prompt = (
        f"Create a study guide in {language_name} based only on the chapter below. "
        'Return valid JSON with exactly these keys: "questions" (an array of 4 '
        'Socratic active-recall questions), "takeaways" (an array of 3 concise '
        'key takeaways), and "summary" (an array of exactly 3 concise points). '
        "Do not include markdown fences or any text outside the JSON object.\n\n"
        f"Chapter:\n{text}"
    )

    response, telemetry = await call_sarvam(
        product="sarvam-105b",
        model=MODEL,
        language=language,
        operation=lambda client: client.chat.completions(
            messages=[
                {"role": "system", "content": "You are a careful multilingual reading tutor."},
                {"role": "user", "content": prompt},
            ],
            model=MODEL,
            max_tokens=8192,
            stream=False,
        ),
    )
    choices = _field(response, "choices", [])
    content = _field(_field(choices[0], "message", {}), "content") if choices else None
    if not isinstance(content, str):
        raise TypeError("Sarvam returned an empty study guide.")
    try:
        guide = json.loads(content)
    except json.JSONDecodeError as error:
        raise ValueError("Sarvam returned a study guide that was not valid JSON.") from error
    if (
        not isinstance(guide, dict)
        or not isinstance(guide.get("questions"), list)
        or not isinstance(guide.get("takeaways"), list)
        or not isinstance(guide.get("summary"), list)
        or len(guide["summary"]) != 3
        or not all(
            isinstance(item, str) and item.strip()
            for key in ("questions", "takeaways", "summary")
            for item in guide[key]
        )
    ):
        raise ValueError("Sarvam returned a study guide with an invalid structure.")
    guide["telemetry"] = telemetry
    return guide, telemetry
