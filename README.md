# GranthaPulse

GranthaPulse is a multilingual reading companion for the Sarvam AI Year-End Hackathon, Track 01: Read More Books. It turns a chapter into Socratic active recall, a side-by-side Indian-language translation, and natural Indic narration.

## Local setup

### Backend

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
cp backend/.env.example .env
# Add your SARVAM_API_KEY to .env
uvicorn backend.main:app --reload
```

The API listens on `http://localhost:8000`. Without a key, `/api/health` and `/api/samples` still work; Sarvam endpoints return HTTP 503 with setup guidance.

### Frontend

In another terminal:

```bash
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3000`. Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` if the backend is hosted elsewhere. The three public-domain samples can be loaded without signing in.

## Environment variables

| Variable | Used by | Description |
| --- | --- | --- |
| `SARVAM_API_KEY` | Backend | Sarvam API subscription key; required for live generation, translation, and audio. |
| `FRONTEND_ORIGINS` | Backend | Comma-separated allowed browser origins; defaults to `http://localhost:3000,http://127.0.0.1:3000`. |
| `NEXT_PUBLIC_API_URL` | Frontend | Backend base URL; defaults to `http://localhost:8000`. |

## Architecture

- `backend/`: Python 3.11 FastAPI API and async Sarvam SDK services. Shared request handling adds bounded exponential backoff for HTTP 429 and consistent product/model/latency/language/request-ID/status telemetry.
- `frontend/`: Next.js 16 App Router, TypeScript, and Tailwind CSS v4 reading interface with a persistent 10-language selector and Sarvam Engine Inspector.
- `data/samples/`: Three public-domain chapter samples and matching PDFs for a no-login demo.
- `render.yaml` and `frontend/vercel.json`: Render API and Vercel frontend deployment configuration.

## Sarvam product checklist

- [x] Sarvam 105B — Socratic active-recall study guides.
- [x] Mayura / Sarvam Translate — chapter translation and optional Roman-script transliteration.
- [x] Bulbul — Indic narration using `bulbul:v4-flash`.
- [ ] Document AI — PDF parsing and extraction (Milestone 2).
- [ ] Saaras — speech recognition (Milestone 2).
- [ ] Saaras — speech translation (Milestone 2).
- [ ] Voice Agents — spoken recall sessions (Milestone 2).
- [ ] Dictate — margin dictation (Milestone 2).
- [ ] Prism — mastery grading (Milestone 2).
- [ ] Content Studio — audio dubbing (Milestone 3).
- [ ] Cowork — weekly learning digest (Milestone 3).

## Verification

From the repository root:

```bash
ruff check backend
pytest backend/tests
cd frontend
npm run typecheck
npm run build
```
