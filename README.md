# GranthaPulse

GranthaPulse is a zero-login, Vercel-native active-recall reading studio for the Sarvam AI Year-End Hackathon (Track 01: Read More Books), powered by **9 live Sarvam AI products** across **10 Indian languages plus `en-IN`**.

Live production: `https://granthapulse.vercel.app`

## Local setup

```bash
npm install
cp .env.example .env.local
# Set SARVAM_API_KEY in .env.local
npm run dev
```

Open `http://localhost:3000`.

Without `SARVAM_API_KEY`, the interface and health endpoint remain available. Live Sarvam routes return HTTP `503` with `{ "error": "SARVAM_API_KEY is not configured" }`. HTTP `429` is retried with exponential backoff, and HTTP `402` (credits exhausted) is never retried and surfaces clearly.

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | Live demo | Sarvam SDK (`sarvamai`), Prism REST, and Token Factory OpenAI-compatible client |

## Supported languages

`hi-IN`, `bn-IN`, `ta-IN`, `te-IN`, `mr-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`, `or-IN` (normalized to `od-IN` for APIs that require it; kept as `or-IN` for Dictate), and `en-IN`.

## Architecture

- `src/app/api/**/route.ts`: Vercel Node.js route handlers (`runtime = "nodejs"`, `maxDuration = 60`).
- `src/lib/sarvam.ts`: Shared client helper, `429` retry, `402` error formatting, and telemetry wrapper.
- `src/lib/languages.ts`: Shared client-safe list of 10 Indian languages + `en-IN`.
- `src/data/samples.ts`: Three public-domain reading chapters.
- `public/samples/sample-chapter.pdf`: Bundled 1-page sample PDF for 1-click Document AI testing.
- `public/samples/sample-voice.wav`: Bundled reference WAV (Bulbul) for 1-click Voice Cloning testing.
- `src/components/EngineInspector.tsx`: Live Sarvam Engine Inspector call log.
- `src/components/landing/`: 3D India Gate landing page, sanctuary book chamber, celestial theme toggles, and interactive vector India map.
- `src/components/landing/data/india-states.topo.json`: Local bundled TopoJSON map dataset (36 geometries, zero external CDN requests).
- `src/components/landing/config/assets.ts`: Asset config including the optional `ASSETS.indiaGateGlb` hook (`null` uses the procedural 3D monument).
- `src/components/GranthaStudio.tsx`: Reading, recall, studio (Document AI, Dictate, Voice Cloning), and cross-book workspace.
- `src/app/page.tsx`: Root router rendering the 3D landing page by default and the studio on `/?lang=<code>` deep links.

## Landing page & deep links

Visiting `/` launches the minimal 3D India Gate experience (Light/Dark celestial toggles at scroll `0%`, scrolling through the arch into the sanctuary book chamber, and clicking the book to open the vector India atlas). Selecting a highlighted state navigates directly to `/?lang=<code>` (for example `/?lang=bn-IN` for Bengali or `/?lang=or-IN` for Odia) with that language pre-selected in the Reading Studio. Any empty or invalid `?lang=` value falls back to the landing page.

To swap the procedural monument for a custom hosted GLB model, set `ASSETS.indiaGateGlb` in `src/components/landing/config/assets.ts` to the model URL (for example `"/landing/india-gate.glb"`). `GLTFLoader` is dynamically imported only when `indiaGateGlb` is non-null.

## Product matrix (9/11 Live Sarvam AI Products)

| # | Product | Status | Route |
| --- | --- | --- | --- |
| 1 | Sarvam 105B | Live | `POST /api/study-guide` |
| 2 | Mayura | Live | `POST /api/translate` |
| 3 | Bulbul | Live | `POST /api/tts` |
| 4 | Saaras | Live | `POST /api/stt` |
| 5 | Sarvam Prism | Live | `POST /api/prism/grade` |
| 6 | Token Factory | Live | `POST /api/token-factory/search` |
| 7 | Document AI | Live | `POST /api/doc-ai/parse` |
| 8 | Dictate | Live | `POST /api/dictate` |
| 9 | Content Studio (Voice Cloning) | Live | `POST /api/studio/voice-clone` |

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```
