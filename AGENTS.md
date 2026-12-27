# GranthaPulse contributor guide

## Architecture

- Keep API routes in `backend/main.py` and Sarvam product integrations in `backend/services/`.
- All Sarvam requests must use `SARVAM_API_KEY` through `AsyncSarvamAI`, share the bounded 429 retry and telemetry wrapper, and return HTTP 503 when credentials are absent.
- Never place mocked or canned Sarvam responses in production services; mock the SDK only in `backend/tests/`.
- Keep the frontend in `frontend/` as a Next.js App Router TypeScript application. Use the shared Indian-language codes and keep the language switcher and Engine Inspector available throughout the reading flow.
- Keep no-login, public-domain demo chapters and their PDFs together in `data/samples/`.

## Verification

Run `ruff check backend` and `pytest backend/tests` from the repository root. Run `npm run typecheck` and `npm run build` from `frontend/`.

## Sarvam SDK reference

Before changing a product integration, review [the Sarvam SDK notes](.github/copilot-instructions.md) for Document AI, Prism, Saaras, Bulbul, and Cowork API-specific constraints.
