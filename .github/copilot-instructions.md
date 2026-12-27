# Sarvam SDK implementation notes

Keep Sarvam calls in backend service modules, use `SARVAM_API_KEY` through `AsyncSarvamAI`, and add telemetry for each product request. Never substitute mock responses in production code; API-key absence must return HTTP 503. Mocks belong only in pytest.

## Document AI

- For `doc_ai.parse` and `doc_ai.extract`, `file` must be a list, including when there is only one file.
- Pass `job_id` positionally to `get_status(job_id)`.
- Pass schemas as `json.dumps(schema)`.

## Sarvam Prism

- Use synchronous, text-only JSON requests with `POST /v2/systemone`.
- Image input and streaming are not supported.
- Supported modes: `noul`, `choice` (2–255 options), and `score` (2–10 levels).
- The token limit is 32,768 tokens per question.

## Saaras

- Use `model="saaras:v4"`.
- Supported modes: `transcribe`, `translate`, `verbatim`, `translit`, and `codemix`.

## Bulbul

- Use `model="bulbul:v4-flash"`.
- The response `audios` array contains base64-encoded audio; decode it before serving or playing audio.

## Cowork

- Use `SarvamManagedAgents()` from `sarvam-managed-agents`.
- Authenticate with `SARVAM_API_KEY` against `https://chat.sarvamclaw.sarvam.ai`.
