"use client";

export type InspectorEvent = {
  product: string;
  model: string;
  endpoint: string;
  latency_ms: number;
  language: string;
  status: "success" | "error";
  timestamp: string;
};

export default function EngineInspector({
  events,
}: {
  events: InspectorEvent[];
}) {
  return (
    <details className="engine-inspector">
      <summary>
        <span>Sarvam Engine Inspector</span>
        <span className="call-badge">{events.length} calls</span>
      </summary>
      {events.length === 0 ? (
        <p className="inspector-empty">No API calls in this session.</p>
      ) : (
        <div className="inspector-table">
          {events.map((event, index) => (
            <div className="inspector-row" key={`${event.timestamp}-${index}`}>
              <strong>{event.product}</strong>
              <span>{event.model}</span>
              <span>{event.language}</span>
              <span>{event.latency_ms} ms</span>
              <span className={`status-${event.status}`}>{event.status}</span>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}
