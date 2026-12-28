"use client";

import { useEffect, useRef, useState } from "react";
import type { InspectorEvent } from "@/components/EngineInspector";
import type { LanguageCode } from "@/lib/languages";

type CallState =
  | "IDLE"
  | "CONNECTING"
  | "CONNECTED"
  | "LISTENING"
  | "SPEAKING"
  | "ERROR";

type TranscriptLine = {
  id: string;
  role: "user" | "bot" | "system";
  text: string;
  timestamp: string;
};

type VoiceAgentConfig = {
  configured: boolean;
  appId: string | null;
  orgId: string | null;
  workspaceId: string | null;
  apiKeyConfigured: boolean;
  voiceApiKeyConfigured: boolean;
  missing: string[];
};

const LANGUAGE_TO_SARVAM_NAME: Record<LanguageCode, string> = {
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
  "en-IN": "English",
};

function mapSdkState(raw: string): CallState {
  switch (raw) {
    case "connecting":
      return "CONNECTING";
    case "connected":
      return "CONNECTED";
    case "listening":
      return "LISTENING";
    case "speaking":
      return "SPEAKING";
    case "error":
      return "ERROR";
    default:
      return "IDLE";
  }
}

export interface VoiceRecallCallProps {
  chapterTitle: string;
  chapterExcerpt: string;
  language: LanguageCode;
  onLogEvent: (event: InspectorEvent) => void;
}

export function VoiceRecallCall({
  chapterTitle,
  chapterExcerpt,
  language,
  onLogEvent,
}: VoiceRecallCallProps) {
  const [callState, setCallState] = useState<CallState>("IDLE");
  const [muted, setMuted] = useState(false);
  const [callError, setCallError] = useState("");
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [configNotice, setConfigNotice] = useState<string>("");
  const agentRef = useRef<{
    stop: () => Promise<void>;
    mute: () => void;
    unmute: () => void;
  } | null>(null);
  const callStartedAtRef = useRef<number>(0);
  const stoppingOnErrorRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      const current = agentRef.current;
      agentRef.current = null;
      if (current) {
        void current.stop().catch(() => {});
      }
    };
  }, []);

  function pushEvent(status: "success" | "error", endpoint: string, latencyMs: number) {
    onLogEvent({
      product: "Voice Agents",
      model: "sarvam-voice-agent",
      endpoint,
      latency_ms: Math.max(0, Math.round(latencyMs)),
      language,
      status,
      timestamp: new Date().toISOString(),
    });
  }

  function appendLine(role: TranscriptLine["role"], text: string) {
    const clean = text.trim();
    if (!clean) return;
    setTranscript((prev) => [
      ...prev.slice(-40),
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role,
        text: clean,
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
  }

  async function startCall() {
    if (agentRef.current) return;
    setCallError("");
    setConfigNotice("");
    setTranscript([]);
    setCallState("CONNECTING");
    callStartedAtRef.current = performance.now();

    try {
      const configRes = await fetch("/api/voice-agent/config", {
        cache: "no-store",
      });
      const configData = (await configRes.json()) as VoiceAgentConfig;

      if (!configRes.ok || !configData.configured || !configData.appId || !configData.orgId || !configData.workspaceId) {
        const missingList =
          configData.missing && configData.missing.length > 0
            ? configData.missing.join(", ")
            : "SARVAM_ORG_ID, SARVAM_WORKSPACE_ID";
        const message = `Voice Agents requires ${missingList} configured on the server before starting a live WebSocket call.`;
        setConfigNotice(message);
        setCallError(message);
        setCallState("ERROR");
        pushEvent(
          "error",
          "/api/voice-agent/config",
          performance.now() - callStartedAtRef.current,
        );
        return;
      }

      // Lazy-import browser SDK only on user gesture so Web Audio/mic permissions stay clean.
      const sdk = await import("@sarvam/voice-agents-sdk/browser");
      const {
        ConversationAgent,
        BrowserAudioInterface,
        InteractionType,
      } = sdk;

      const audioInterface = new BrowserAudioInterface(16000);
      const initialLanguageName =
        LANGUAGE_TO_SARVAM_NAME[language] ?? "English";

      stoppingOnErrorRef.current = false;

      const agent = new ConversationAgent({
        apiKey: "",
        baseUrl: "/api/voice-agent/",
        platform: "browser",
        audioInterface,
        config: {
          org_id: configData.orgId,
          workspace_id: configData.workspaceId,
          app_id: configData.appId,
          user_identifier: "granthapulse-reader",
          user_identifier_type: "custom",
          interaction_type: InteractionType.CALL,
          input_sample_rate: 16000,
          output_sample_rate: 16000,
          initial_language_name: initialLanguageName as NonNullable<
            ConstructorParameters<typeof ConversationAgent>[0]["config"]["initial_language_name"]
          >,
          agent_variables: {
            chapter_title: chapterTitle,
            chapter_excerpt: chapterExcerpt.slice(0, 1500),
            user_name: "Reader",
          },
        },
        stateCallback: (newState) => {
          setCallState(mapSdkState(String(newState)));
        },
        startCallback: async () => {
          setMuted(false);
          appendLine("system", `Recall call started in ${initialLanguageName}.`);
          pushEvent(
            "success",
            "/api/voice-agent/orgs/.../url",
            performance.now() - callStartedAtRef.current,
          );
        },
        endCallback: async () => {
          if (stoppingOnErrorRef.current) {
            stoppingOnErrorRef.current = false;
            return;
          }
          setCallState("IDLE");
          setMuted(false);
          agentRef.current = null;
          appendLine("system", "Recall call ended.");
          pushEvent(
            "success",
            "/api/voice-agent/session-end",
            performance.now() - callStartedAtRef.current,
          );
        },
        transcriptCallback: async (msg) => {
          const role = msg.role === "user" ? "user" : "bot";
          appendLine(role, msg.content);
        },
        textCallback: async (msg) => {
          if ("text" in msg && typeof msg.text === "string") {
            appendLine("bot", msg.text);
          }
        },
      });

      agentRef.current = agent;
      await agent.start();
      const connected = await agent.waitForConnect(12);
      if (!connected && agentRef.current === agent) {
        throw new Error(
          "Voice Agents WebSocket did not connect within 12 seconds.",
        );
      }
    } catch (error) {
      const current = agentRef.current;
      agentRef.current = null;
      if (current) {
        stoppingOnErrorRef.current = true;
        await current.stop().catch(() => {});
        stoppingOnErrorRef.current = false;
      }
      const message =
        error instanceof Error
          ? error.message
          : "Unable to start live Socratic recall call.";
      setCallError(message);
      setCallState("ERROR");
      pushEvent(
        "error",
        "/api/voice-agent/orgs/.../url",
        performance.now() - callStartedAtRef.current,
      );
    }
  }

  async function endCall() {
    const current = agentRef.current;
    agentRef.current = null;
    if (current) {
      await current.stop().catch(() => {});
    }
    setMuted(false);
    setCallState("IDLE");
  }

  function toggleMute() {
    const current = agentRef.current;
    if (!current) return;
    if (muted) {
      current.unmute();
      setMuted(false);
    } else {
      current.mute();
      setMuted(true);
    }
  }

  const isActive =
    callState === "CONNECTING" ||
    callState === "CONNECTED" ||
    callState === "LISTENING" ||
    callState === "SPEAKING";

  return (
    <article className="recall-card voice-agent-card">
      <div className="voice-agent-header">
        <div>
          <p className="eyebrow">Voice Agents · Real-time Socratic Call</p>
          <h2>Live Recall Call</h2>
        </div>
        <span className={`call-state-badge state-${callState.toLowerCase()}`}>
          {callState}
        </span>
      </div>
      <p className="studio-desc">
        Speak directly with the Socratic voice tutor grounded in{" "}
        <strong>{chapterTitle}</strong> ({LANGUAGE_TO_SARVAM_NAME[language]}).
        The browser SDK authenticates strictly through{" "}
        <code>/api/voice-agent/</code> so keys stay server-side.
      </p>

      <div className="record-controls">
        {!isActive ? (
          <button
            className="button primary"
            type="button"
            onClick={startCall}
          >
            Start Live Recall Call
          </button>
        ) : (
          <>
            <button
              className="button secondary"
              type="button"
              onClick={toggleMute}
            >
              {muted ? "Unmute mic" : "Mute mic"}
            </button>
            <button
              className="record-button recording"
              type="button"
              onClick={endCall}
            >
              End call
            </button>
          </>
        )}
        <span>
          {isActive
            ? muted
              ? "Microphone muted"
              : "Live audio session"
            : "Ready when you click"}
        </span>
      </div>

      {configNotice && (
        <p className="voice-config-notice" role="status">
          {configNotice}
        </p>
      )}
      {callError && !configNotice && (
        <p className="voice-config-notice" role="alert">
          {callError}
        </p>
      )}

      {transcript.length > 0 ? (
        <div className="transcript-box" aria-live="polite">
          {transcript.map((line) => (
            <div className={`transcript-line role-${line.role}`} key={line.id}>
              <span className="transcript-role">
                {line.role === "user"
                  ? "Reader"
                  : line.role === "bot"
                    ? "Tutor"
                    : "System"}
              </span>
              <p>{line.text}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="placeholder">
          Live conversation transcript will appear here during a call.
        </p>
      )}
    </article>
  );
}
