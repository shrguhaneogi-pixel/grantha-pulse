"use client";

import { useRef, useState } from "react";
import EngineInspector, {
  type InspectorEvent,
} from "@/components/EngineInspector";
import { sampleChapters } from "@/data/samples";

const languages = [
  ["hi-IN", "हिन्दी"],
  ["bn-IN", "বাংলা"],
  ["ta-IN", "தமிழ்"],
  ["te-IN", "తెలుగు"],
  ["mr-IN", "मराठी"],
  ["gu-IN", "ગુજરાતી"],
  ["kn-IN", "ಕನ್ನಡ"],
  ["ml-IN", "മലയാളം"],
  ["pa-IN", "ਪੰਜਾਬੀ"],
  ["or-IN", "ଓଡ଼ିଆ"],
  ["en-IN", "English"],
] as const;

type StudyGuide = {
  digest: string[];
  questions: string[];
  key_terms: { term: string; meaning: string }[];
};

type Grade = {
  calibrated: Record<string, number>;
  selected_level: string;
  next_review: string;
};

export default function Home() {
  const [tab, setTab] = useState("read");
  const [language, setLanguage] = useState("hi-IN");
  const [sampleId, setSampleId] = useState(sampleChapters[0].id);
  const [customText, setCustomText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [guide, setGuide] = useState<StudyGuide | null>(null);
  const [audio, setAudio] = useState("");
  const [answer, setAnswer] = useState("");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [searchQuestion, setSearchQuestion] = useState("");
  const [searchAnswer, setSearchAnswer] = useState("");
  const [mode, setMode] = useState("formal");
  const [outputScript, setOutputScript] = useState("");
  const [events, setEvents] = useState<InspectorEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const selectedSample =
    sampleChapters.find((chapter) => chapter.id === sampleId) ??
    sampleChapters[0];
  const sourceText = customText.trim() || selectedSample.text;

  function addTelemetry(payload: unknown) {
    if (
      typeof payload === "object" &&
      payload !== null &&
      "telemetry" in payload
    ) {
      setEvents((current) => [
        (payload as { telemetry: InspectorEvent }).telemetry,
        ...current,
      ]);
    }
  }

  async function apiPost<T>(
    path: string,
    body: BodyInit | Record<string, unknown>,
  ): Promise<T> {
    const response = await fetch(path, {
      method: "POST",
      headers:
        body instanceof FormData
          ? undefined
          : { "Content-Type": "application/json" },
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
    const payload = (await response.json()) as T & {
      error?: string;
      telemetry?: InspectorEvent;
    };
    addTelemetry(payload);
    if (!response.ok) throw new Error(payload.error ?? "Request failed");
    return payload;
  }

  async function translateText(text: string) {
    if (language === "en-IN") {
      setTranslatedText(text);
      return;
    }
    const result = await apiPost<{ translated_text: string }>(
      "/api/translate",
      {
        text,
        source_language: "en-IN",
        target_language: language,
        mode,
        output_script: outputScript || null,
      },
    );
    setTranslatedText(result.translated_text);
  }

  async function generateGuide(text: string) {
    const result = await apiPost<StudyGuide & { telemetry: InspectorEvent }>(
      "/api/study-guide",
      { text, language },
    );
    setGuide({
      digest: result.digest,
      questions: result.questions,
      key_terms: result.key_terms,
    });
  }

  async function narrate(text: string) {
    const result = await apiPost<{
      audio_base64: string;
      content_type: string;
    }>("/api/tts", { text, language });
    setAudio(`data:${result.content_type};base64,${result.audio_base64}`);
  }

  async function runDemo() {
    setBusy(true);
    setError("");
    setCustomText("");
    setSampleId(sampleChapters[0].id);
    setTranslatedText("");
    setGuide(null);
    setAudio("");
    try {
      await generateGuide(sampleChapters[0].text);
      await translateText(sampleChapters[0].text);
      await narrate(
        `${sampleChapters[0].title}. ${sampleChapters[0].text.slice(0, 500)}`,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The judge demo could not complete.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runAction(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The Sarvam request failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  function changeLanguage(value: string) {
    setLanguage(value);
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        const form = new FormData();
        form.append("audio", blob, "recall.webm");
        form.append("language", language);
        form.append("mode", "transcribe");
        form.append(
          "keyterms",
          JSON.stringify(
            guide?.key_terms.map((item) => item.term).slice(0, 50) ?? [],
          ),
        );
        try {
          setBusy(true);
          const result = await apiPost<{ transcript: string }>("/api/stt", form);
          setAnswer(result.transcript);
        } catch (requestError) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Recording could not be transcribed.",
          );
        } finally {
          setBusy(false);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access is unavailable.");
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    setRecording(false);
  }

  return (
    <main>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">G</span>
          <span>GranthaPulse</span>
        </div>
        <div className="language-control">
          <label htmlFor="language">Reading language</label>
          <select
            id="language"
            value={language}
            onChange={(event) => changeLanguage(event.target.value)}
          >
            {languages.map(([code, name]) => (
              <option key={code} value={code}>
                {name} · {code}
              </option>
            ))}
          </select>
        </div>
      </header>

      <section className="hero content-width">
        <p className="eyebrow">Active recall reading studio</p>
        <h1>Read deeply.<br />Remember what matters.</h1>
        <div className="demo-row">
          <select
            aria-label="Sample chapter"
            value={sampleId}
            onChange={(event) => {
              setSampleId(event.target.value);
              setCustomText("");
              setTranslatedText("");
              setGuide(null);
            }}
          >
            {sampleChapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.title}
              </option>
            ))}
          </select>
          <button
            className="button primary"
            type="button"
            onClick={runDemo}
            disabled={busy}
          >
            {busy ? "Working…" : "1-Click Judge Demo"}
          </button>
        </div>
      </section>

      {error && (
        <p className="error-banner content-width" role="alert">
          {error}
        </p>
      )}

      <nav className="tabs content-width" aria-label="Reading workspace">
        {[
          ["read", "Read & Listen"],
          ["recall", "Voice & Active Recall"],
          ["connections", "Cross-Book Connections"],
        ].map(([id, label]) => (
          <button
            type="button"
            key={id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "read" && (
        <section className="workspace content-width">
          <article className="reading-column">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{selectedSample.author}</p>
                <h2>{selectedSample.title}</h2>
              </div>
              <span className="theme-tag">{selectedSample.theme}</span>
            </div>
            <label className="custom-label" htmlFor="custom-chapter">
              Or paste a custom chapter
            </label>
            <textarea
              id="custom-chapter"
              value={customText}
              onChange={(event) => setCustomText(event.target.value)}
              placeholder="Paste chapter text here"
              rows={4}
            />
            <div className="translation-controls">
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value)}
                aria-label="Translation tone"
              >
                <option value="formal">Formal</option>
                <option value="modern-colloquial">Modern colloquial</option>
                <option value="code-mixed">Code-mixed</option>
              </select>
              <select
                value={outputScript}
                onChange={(event) => setOutputScript(event.target.value)}
                aria-label="Transliteration"
              >
                <option value="">Native script</option>
                <option value="roman">Roman script</option>
                <option value="fully-native">Fully native</option>
              </select>
              <button
                className="button secondary"
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() => translateText(sourceText))
                }
              >
                Translate
              </button>
            </div>
            <div className="text-columns">
              <div>
                <h3>Original · English</h3>
                <p>{sourceText}</p>
              </div>
              <div>
                <h3>
                  {languages.find(([code]) => code === language)?.[1]} · {language}
                </h3>
                {translatedText ? (
                  <p>{translatedText}</p>
                ) : (
                  <p className="placeholder">Choose Translate to begin.</p>
                )}
              </div>
            </div>
          </article>

          <aside className="guide-column">
            <p className="eyebrow">Sarvam 105B</p>
            <h2>Active-recall guide</h2>
            <div className="guide-actions">
              <button
                className="button secondary"
                type="button"
                disabled={busy}
                onClick={() => runAction(() => generateGuide(sourceText))}
              >
                Generate guide
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={busy || !guide}
                onClick={() =>
                  runAction(() =>
                    narrate(
                      [
                        ...(guide?.digest ?? []),
                        ...(guide?.questions ?? []),
                      ].join(" "),
                    ),
                  )
                }
              >
                Narrate Bulbul
              </button>
            </div>
            {guide ? (
              <div className="guide-content">
                <h3>Three-point digest</h3>
                <ol>
                  {guide.digest.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ol>
                <h3>Socratic recall</h3>
                <ol>
                  {guide.questions.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ol>
                <h3>Key terms</h3>
                {guide.key_terms.map((item, index) => (
                  <p key={index}>
                    <strong>{item.term}</strong> — {item.meaning}
                  </p>
                ))}
              </div>
            ) : (
              <p className="placeholder">A guided recall structure will appear here.</p>
            )}
            {audio && (
              <audio className="audio-player" controls src={audio}>
                Audio playback is unavailable.
              </audio>
            )}
          </aside>
        </section>
      )}

      {tab === "recall" && (
        <section className="recall-grid content-width">
          <article className="recall-card">
            <p className="eyebrow">Saaras speech recall</p>
            <h2>Answer in your own words</h2>
            <div className="record-controls">
              <button
                className={`record-button ${recording ? "recording" : ""}`}
                type="button"
                onClick={recording ? stopRecording : startRecording}
                disabled={busy && !recording}
              >
                {recording ? "Stop recording" : "Record Answer"}
              </button>
              <span>{recording ? "Listening…" : "Microphone ready"}</span>
            </div>
            <label htmlFor="recall-answer">Typed or transcribed recall</label>
            <textarea
              id="recall-answer"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              rows={8}
              placeholder="Explain what you remember without looking back."
            />
            <button
              className="button primary"
              type="button"
              disabled={busy || !answer.trim()}
              onClick={() =>
                runAction(async () => {
                  const result = await apiPost<Grade>(
                    "/api/prism/grade",
                    { source: sourceText, answer, language },
                  );
                  setGrade(result);
                })
              }
            >
              Grade Mastery
            </button>
          </article>
          <aside className="grade-card">
            <p className="eyebrow">Sarvam Prism</p>
            <h2>Calibrated mastery</h2>
            {grade ? (
              <>
                <div className="probability-bars">
                  {Object.entries(grade.calibrated).map(([level, probability]) => (
                    <div className="probability-row" key={level}>
                      <span>{level}</span>
                      <div className="probability-track">
                        <div
                          className="probability-fill"
                          style={{ width: `${probability * 100}%` }}
                        />
                      </div>
                      <strong>{Math.round(probability * 100)}%</strong>
                    </div>
                  ))}
                </div>
                <p className="grade-result">
                  Selected level: <strong>{grade.selected_level}</strong>
                </p>
                <p className="review-result">
                  Next review: <strong>{grade.next_review}</strong>
                </p>
              </>
            ) : (
              <p className="placeholder">
                A five-level probability distribution and spaced-review date will appear here.
              </p>
            )}
          </aside>
        </section>
      )}

      {tab === "connections" && (
        <section className="connections content-width">
          <div className="connection-heading">
            <p className="eyebrow">Token Factory</p>
            <h2>Cross-book connections</h2>
            <p>
              Ask one conceptual question across Marcus Aurelius, Panchatantra,
              and Tagore.
            </p>
          </div>
          <div className="search-box">
            <textarea
              value={searchQuestion}
              onChange={(event) => setSearchQuestion(event.target.value)}
              rows={3}
              placeholder="How do attention, trust, and joy shape a deliberate life?"
            />
            <button
              className="button primary"
              type="button"
              disabled={busy || !searchQuestion.trim()}
              onClick={() =>
                runAction(async () => {
                  const result = await apiPost<{ answer: string }>(
                    "/api/token-factory/search",
                    { question: searchQuestion, language },
                  );
                  setSearchAnswer(result.answer);
                })
              }
            >
              Search all chapters
            </button>
          </div>
          {searchAnswer && (
            <article className="search-answer">
              <h3>Grounded synthesis</h3>
              <p>{searchAnswer}</p>
            </article>
          )}
        </section>
      )}

      <section className="inspector-section content-width">
        <EngineInspector events={events} />
      </section>
    </main>
  );
}
