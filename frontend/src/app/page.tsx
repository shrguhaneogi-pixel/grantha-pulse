"use client";

import { ChangeEvent, useEffect, useState } from "react";

type Language = {
  code: string;
  name: string;
};

type Sample = {
  id: string;
  title: string;
  author: string;
  source: string;
  language: string;
  text: string;
  pdf: string;
};

type Telemetry = {
  product: string;
  model: string;
  latency_ms: number;
  language: string;
  request_id: string;
  status: string;
};

type StudyGuide = {
  questions: string[];
  takeaways: string[];
  summary: string[];
  telemetry: Telemetry;
};

type ApiResponse = {
  telemetry: Telemetry;
  [key: string]: unknown;
};

const languages: Language[] = [
  { code: "hi-IN", name: "Hindi" },
  { code: "bn-IN", name: "Bengali" },
  { code: "ta-IN", name: "Tamil" },
  { code: "te-IN", name: "Telugu" },
  { code: "mr-IN", name: "Marathi" },
  { code: "gu-IN", name: "Gujarati" },
  { code: "kn-IN", name: "Kannada" },
  { code: "ml-IN", name: "Malayalam" },
  { code: "pa-IN", name: "Punjabi" },
  { code: "or-IN", name: "Odia" },
];

const upcomingFeatures = [
  { name: "PDF Upload", product: "Document AI", milestone: 2 },
  { name: "Voice Recall", product: "Saaras + Voice Agents", milestone: 2 },
  { name: "Margin Dictation", product: "Dictate", milestone: 2 },
  { name: "Mastery Grading", product: "Prism", milestone: 2 },
  { name: "Audio Dubbing", product: "Content Studio", milestone: 3 },
  { name: "Weekly Digest", product: "Cowork", milestone: 3 },
];

const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(
  /\/$/,
  "",
);

export default function Home() {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [sampleId, setSampleId] = useState("");
  const [activeSample, setActiveSample] = useState<Sample | null>(null);
  const [language, setLanguage] = useState(languages[0].code);
  const [transliteration, setTransliteration] = useState(false);
  const [translatedText, setTranslatedText] = useState("");
  const [guide, setGuide] = useState<StudyGuide | null>(null);
  const [audioSource, setAudioSource] = useState("");
  const [events, setEvents] = useState<Telemetry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${apiUrl}/api/samples`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Sample chapters could not be loaded.");
        return (await response.json()) as Sample[];
      })
      .then((items) => {
        setSamples(items);
        setSampleId(items[0]?.id ?? "");
      })
      .catch(() => setError("Connect the backend to load the sample library."));
  }, []);

  async function postSarvam<T extends ApiResponse>(
    path: string,
    body: Record<string, unknown>,
    fallback: { product: string; model: string; language: string },
  ): Promise<T> {
    const startedAt = performance.now();
    try {
      const response = await fetch(`${apiUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as T & { detail?: string };
      if (!response.ok) {
        throw new Error(result.detail ?? "The Sarvam request could not be completed.");
      }
      setEvents((current) => [result.telemetry, ...current]);
      return result;
    } catch (requestError) {
      setEvents((current) => [
        {
          ...fallback,
          latency_ms: Math.round(performance.now() - startedAt),
          request_id: "Unavailable",
          status: "error",
        },
        ...current,
      ]);
      throw requestError;
    }
  }

  async function translateChapter(text: string, targetLanguage: string) {
    const response = await postSarvam<{ translated_text: string; telemetry: Telemetry }>(
      "/api/translate",
      {
        text,
        source_language: "en-IN",
        target_language: targetLanguage,
        transliteration,
      },
      { product: "mayura", model: "mayura:v1", language: targetLanguage },
    );
    setTranslatedText(response.translated_text);
    return response.translated_text;
  }

  async function generateGuide(text: string, targetLanguage: string) {
    const response = await postSarvam<StudyGuide>(
      "/api/chapters/study-guide",
      { text, language: targetLanguage },
      { product: "sarvam-105b", model: "sarvam-105b", language: targetLanguage },
    );
    setGuide(response);
    return response;
  }

  async function narrate(text: string, targetLanguage: string) {
    const response = await postSarvam<{
      audio_base64: string;
      content_type: string;
      telemetry: Telemetry;
    }>(
      "/api/tts",
      { text, language: targetLanguage },
      { product: "bulbul", model: "bulbul:v4-flash", language: targetLanguage },
    );
    setAudioSource(
      `data:${response.content_type};base64,${response.audio_base64}`,
    );
  }

  async function runDemo() {
    const sample = samples.find((item) => item.id === sampleId);
    if (!sample) return;
    setBusy(true);
    setError("");
    setActiveSample(sample);
    setTranslatedText("");
    setGuide(null);
    setAudioSource("");
    try {
      const nextGuide = await generateGuide(sample.text, language);
      await translateChapter(sample.text, language);
      await narrate(nextGuide.summary.join(" "), language);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The demo could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runAction(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The Sarvam request could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  }

  function changeLanguage(event: ChangeEvent<HTMLSelectElement>) {
    const nextLanguage = event.target.value;
    setLanguage(nextLanguage);
    if (activeSample) {
      void runAction(() => translateChapter(activeSample.text, nextLanguage));
    }
  }

  function chooseSample(event: ChangeEvent<HTMLSelectElement>) {
    setSampleId(event.target.value);
    setActiveSample(null);
    setTranslatedText("");
    setGuide(null);
    setAudioSource("");
  }

  return (
    <main>
      <header className="topbar">
        <a className="wordmark" href="#home" aria-label="GranthaPulse home">
          <span className="wordmark-mark">G</span>
          <span>GranthaPulse</span>
        </a>
        <div className="language-control">
          <label htmlFor="language-switcher">Read in</label>
          <select
            id="language-switcher"
            value={language}
            onChange={changeLanguage}
            disabled={busy}
          >
            {languages.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      <section className="hero content-width" id="home">
        <div className="eyebrow">A reading companion for the curious</div>
        <h1>Read deeply.<br />Remember what matters.</h1>
        <p className="hero-copy">
          Turn a chapter into a conversation with yourself, in the language you
          think in.
        </p>
      </section>

      <section className="demo-bar content-width" aria-labelledby="demo-title">
        <div>
          <p className="eyebrow">01 / Try the reading loop</p>
          <h2 id="demo-title">One chapter. Three Sarvam engines.</h2>
          <p className="demo-copy">
            A ready-to-read classic, a recall guide, a translation, and a voice.
          </p>
        </div>
        <div className="demo-controls">
          <label className="visually-hidden" htmlFor="sample-picker">
            Choose a sample chapter
          </label>
          <select
            id="sample-picker"
            value={sampleId}
            onChange={chooseSample}
            disabled={busy || samples.length === 0}
          >
            {samples.length === 0 && <option value="">Loading samples</option>}
            {samples.map((sample) => (
              <option key={sample.id} value={sample.id}>
                {sample.title}
              </option>
            ))}
          </select>
          <button
            className="button button-primary"
            type="button"
            onClick={runDemo}
            disabled={busy || !sampleId}
          >
            {busy ? "Working…" : "Run 1-click demo"}
          </button>
        </div>
      </section>

      {error && (
        <p className="error-banner content-width" role="alert">
          {error}
        </p>
      )}

      <section className="reading-grid content-width" aria-live="polite">
        <article className="reading-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">02 / The reading room</p>
              <h2>{activeSample?.title ?? "Choose a chapter to begin"}</h2>
            </div>
            {activeSample && (
              <a
                className="text-link"
                href={`${apiUrl}${activeSample.pdf}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open sample PDF
              </a>
            )}
          </div>
          {activeSample ? (
            <>
              <p className="byline">
                {activeSample.author} <span>·</span> {activeSample.source}
              </p>
              <div className="translation-toggle">
                <label>
                  <input
                    type="checkbox"
                    checked={transliteration}
                    onChange={(event) => setTransliteration(event.target.checked)}
                  />
                  Roman-script transliteration
                </label>
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(() => translateChapter(activeSample.text, language))
                  }
                >
                  Translate chapter
                </button>
              </div>
              <div className="text-columns">
                <div>
                  <h3>Original · English</h3>
                  <p className="chapter-text">{activeSample.text}</p>
                </div>
                <div>
                  <h3>{languages.find((item) => item.code === language)?.name}</h3>
                  {translatedText ? (
                    <p className="chapter-text translated-text">{translatedText}</p>
                  ) : (
                    <p className="empty-state">
                      Your translation will appear here, alongside the original.
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="empty-state">
              Select a public-domain sample above and start a one-click reading
              session.
            </p>
          )}
        </article>

        <aside className="guide-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">03 / Active recall</p>
              <h2>Your study guide</h2>
            </div>
          </div>
          {activeSample && (
            <button
              className="button button-secondary full-width"
              type="button"
              disabled={busy}
              onClick={() => runAction(() => generateGuide(activeSample.text, language))}
            >
              Generate recall guide
            </button>
          )}
          {guide ? (
            <div className="guide-content">
              <h3>Think it through</h3>
              <ol>
                {guide.questions.map((question, index) => (
                  <li key={`${index}-${question}`}>{question}</li>
                ))}
              </ol>
              <h3>Key takeaways</h3>
              <ul>
                {guide.takeaways.map((takeaway, index) => (
                  <li key={`${index}-${takeaway}`}>{takeaway}</li>
                ))}
              </ul>
              <h3>Three-point summary</h3>
              <ol>
                {guide.summary.map((point, index) => (
                  <li key={`${index}-${point}`}>{point}</li>
                ))}
              </ol>
              <button
                className="button button-secondary full-width"
                type="button"
                disabled={busy}
                onClick={() => runAction(() => narrate(guide.summary.join(" "), language))}
              >
                Play Indic narration
              </button>
              {audioSource && (
                <audio className="audio-player" controls src={audioSource}>
                  Audio playback is not supported by this browser.
                </audio>
              )}
            </div>
          ) : (
            <p className="empty-state guide-empty">
              Questions that make a chapter stay with you will appear here.
            </p>
          )}
        </aside>
      </section>

      <section className="engine-section content-width">
        <details className="engine-inspector">
          <summary>
            <span>
              <span className="eyebrow">Live observability</span>
              <strong>Sarvam Engine Inspector</strong>
            </span>
            <span className="inspector-count">
              {events.length} {events.length === 1 ? "call" : "calls"}
            </span>
          </summary>
          {events.length ? (
            <div className="log-table-wrap">
              <table className="log-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Model</th>
                    <th>Language</th>
                    <th>Latency</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event, index) => (
                    <tr key={`${event.request_id}-${index}`}>
                      <td>{event.product}</td>
                      <td>{event.model}</td>
                      <td>{event.language}</td>
                      <td>{event.latency_ms} ms</td>
                      <td>
                        <span className={`status status-${event.status}`}>
                          {event.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state inspector-empty">
              Sarvam API calls will appear here as you read.
            </p>
          )}
        </details>
      </section>

      <section className="next-section content-width" aria-labelledby="next-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The reading practice, growing</p>
            <h2 id="next-title">More ways to make it yours</h2>
          </div>
          <span className="section-note">On the roadmap</span>
        </div>
        <div className="feature-grid">
          {upcomingFeatures.map((feature) => (
            <article className="feature-card" key={feature.name}>
              <span className="feature-number">
                M{feature.milestone}
              </span>
              <h3>{feature.name}</h3>
              <p>{feature.product}</p>
              <span className="coming-soon">
                Coming in Milestone {feature.milestone}
              </span>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer content-width">
        <span>GranthaPulse</span>
        <span>Built for the Sarvam AI Year-End Hackathon · Track 01</span>
      </footer>
    </main>
  );
}
