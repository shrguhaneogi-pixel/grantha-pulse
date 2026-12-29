"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { X } from "lucide-react";

export type InspectorEvent = {
  product: string;
  model: string;
  endpoint: string;
  latency_ms: number;
  language: string;
  status: "success" | "error";
  timestamp: string;
};

type ProductCatalogItem = {
  product: string;
  model: string;
  endpoint: string;
  role: string;
};

const SARVAM_PRODUCT_CATALOG: readonly ProductCatalogItem[] = [
  {
    product: "Sarvam 105B",
    model: "sarvam-105b",
    endpoint: "/api/study-guide",
    role: "Active-recall guide & key terms",
  },
  {
    product: "Mayura",
    model: "mayura:v1",
    endpoint: "/api/translate",
    role: "10-language translation & script",
  },
  {
    product: "Bulbul",
    model: "bulbul:v4-flash",
    endpoint: "/api/tts",
    role: "Expressive chapter narration",
  },
  {
    product: "Saaras",
    model: "saaras:v4",
    endpoint: "/api/stt",
    role: "Spoken recall transcription",
  },
  {
    product: "Sarvam Prism",
    model: "sarvam-prism",
    endpoint: "/api/prism/grade",
    role: "Calibrated 5-level grading",
  },
  {
    product: "Token Factory",
    model: "deepseekv4.1-flash-1214",
    endpoint: "/api/token-factory/search",
    role: "Cross-book citation synthesis",
  },
  {
    product: "Document AI",
    model: "sarvam-vision-v1",
    endpoint: "/api/doc-ai/parse",
    role: "PDF & page image parsing",
  },
  {
    product: "Dictate",
    model: "dictate-v1",
    endpoint: "/api/dictate",
    role: "Commonplace margin dictation",
  },
  {
    product: "Content Studio (Voice Cloning)",
    model: "voice-clone-v1",
    endpoint: "/api/studio/voice-clone",
    role: "Narrator voice clone synthesis",
  },
  {
    product: "Voice Agents",
    model: "sarvam-voice-agent",
    endpoint: "/api/voice-agent/*",
    role: "Live Socratic oral examination",
  },
  {
    product: "Cowork / Managed Agents",
    model: "managed-agents",
    endpoint: "/api/cowork/digest",
    role: "Retention plan compilation",
  },
];

function formatTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export interface EngineInspectorProps {
  events: InspectorEvent[];
  open: boolean;
  onClose: () => void;
  triggerRef?: RefObject<HTMLButtonElement | null>;
}

export default function EngineInspector({
  events,
  open,
  onClose,
  triggerRef,
}: EngineInspectorProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const backdropMouseDownRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerRef?.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, triggerRef]);

  const summary = useMemo(() => {
    const byProduct = new Map<
      string,
      { latest: InspectorEvent; count: number }
    >();

    for (const event of events) {
      const existing = byProduct.get(event.product);
      if (existing) {
        existing.count += 1;
      } else {
        byProduct.set(event.product, { latest: event, count: 1 });
      }
    }

    const totalLatency = events.reduce((acc, ev) => acc + ev.latency_ms, 0);
    const avgLatency =
      events.length > 0 ? Math.round(totalLatency / events.length) : null;

    const liveProducts = SARVAM_PRODUCT_CATALOG.filter((item) => {
      const entry = byProduct.get(item.product);
      return entry?.latest.status === "success";
    }).length;

    const touchedProducts = SARVAM_PRODUCT_CATALOG.filter((item) =>
      byProduct.has(item.product),
    ).length;

    return {
      byProduct,
      avgLatency,
      liveProducts,
      touchedProducts,
    };
  }, [events]);

  if (!open) return null;

  return (
    <div
      className="ll-inspector-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        backdropMouseDownRef.current = event.target === event.currentTarget;
        if (backdropMouseDownRef.current) {
          event.preventDefault();
        }
      }}
      onClick={(event) => {
        if (
          backdropMouseDownRef.current &&
          event.target === event.currentTarget
        ) {
          onClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <aside
        ref={drawerRef}
        className="ll-inspector-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inspector-drawer-title"
      >
        <header className="ll-inspector-header">
          <div>
            <p className="ll-inspector-eyebrow">Live Session Telemetry</p>
            <h2 id="inspector-drawer-title">Sarvam Engine Inspector</h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="ll-inspector-close"
            onClick={onClose}
            aria-label="Close Sarvam Engine Inspector"
          >
            <X size={18} strokeWidth={1.6} aria-hidden="true" />
            <span>Close</span>
          </button>
        </header>

        <div className="ll-inspector-body">
          <section
            className="ll-inspector-metrics"
            aria-label="Session summary"
          >
            <div className="ll-inspector-metric">
              <span className="ll-metric-label">Calls</span>
              <strong className="ll-metric-value">{events.length}</strong>
            </div>
            <div className="ll-inspector-metric">
              <span className="ll-metric-label">Products Live</span>
              <strong className="ll-metric-value">
                {summary.liveProducts}/{SARVAM_PRODUCT_CATALOG.length}
              </strong>
            </div>
            <div className="ll-inspector-metric">
              <span className="ll-metric-label">Avg Latency</span>
              <strong className="ll-metric-value">
                {summary.avgLatency !== null
                  ? `${summary.avgLatency} ms`
                  : "—"}
              </strong>
            </div>
          </section>

          <section className="ll-inspector-section">
            <div className="ll-inspector-subhead">
              <h3>11/11 Product Matrix</h3>
              <span>
                {summary.touchedProducts} invoked · {summary.liveProducts}{" "}
                succeeded
              </span>
            </div>
            <div className="ll-matrix-list">
              {SARVAM_PRODUCT_CATALOG.map((item) => {
                const entry = summary.byProduct.get(item.product);
                const state = entry ? entry.latest.status : "idle";
                const stateLabel =
                  state === "success"
                    ? "LIVE"
                    : state === "error"
                      ? "ERR"
                      : "IDLE";
                return (
                  <div
                    className={`ll-matrix-row is-${state}`}
                    key={item.product}
                  >
                    <div className="ll-matrix-name">
                      <span
                        className={`ll-status-dot is-${state}`}
                        aria-hidden="true"
                      />
                      <div>
                        <strong>{item.product}</strong>
                        <span className="ll-matrix-model">{item.model}</span>
                      </div>
                    </div>
                    <div className="ll-matrix-meta">
                      <span className="ll-matrix-latency">
                        {entry ? `${entry.latest.latency_ms} ms` : "—"}
                      </span>
                      {entry && entry.count > 1 && (
                        <span className="ll-matrix-count">{entry.count}x</span>
                      )}
                      <span className={`ll-status-pill is-${state}`}>
                        {stateLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="ll-inspector-section">
            <div className="ll-inspector-subhead">
              <h3>Request Ledger</h3>
              <span>{events.length} recorded</span>
            </div>
            {events.length === 0 ? (
              <p className="ll-inspector-empty">
                No API calls in this session yet. Run 1-Click Judge Demo or any
                studio control to inspect live Sarvam AI telemetry.
              </p>
            ) : (
              <div className="inspector-table">
                {events.map((event, index) => (
                  <div
                    className="inspector-row"
                    key={`${event.timestamp}-${event.product}-${index}`}
                  >
                    <div className="ll-ledger-primary">
                      <strong>{event.product}</strong>
                      <span className="ll-ledger-endpoint">
                        {event.model} · {event.endpoint}
                      </span>
                    </div>
                    <div className="ll-ledger-meta">
                      <span>{event.language}</span>
                      <span>{event.latency_ms} ms</span>
                      <span className={`status-${event.status}`}>
                        {event.status}
                      </span>
                      <time dateTime={event.timestamp}>
                        {formatTime(event.timestamp)}
                      </time>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
