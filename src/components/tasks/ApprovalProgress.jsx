// frontend/src/components/tasks/ApprovalProgress.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { timeAgo } from "@/lib/format";
import { humanize, statusLabel } from "@/lib/tasks";

// Hidden until asked for, so the decision screen stays simple.
// GET /workflows/instances/{id} returns { instance, steps }; /history returns { items }.
export default function ApprovalProgress({ instanceId }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);

  async function show() {
    setOpen(true);
    if (data) return;
    setLoading(true);
    setError("");
    try {
      const [inst, hist] = await Promise.all([
        apiFetch(`/workflows/instances/${instanceId}`),
        apiFetch(`/workflows/instances/${instanceId}/history`),
      ]);
      setData(inst);
      setHistory(Array.isArray(hist) ? hist : hist?.items ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!instanceId) return null;

  if (!open) {
    return (
      <section className="card">
        <h2 className="card-title">Who has seen this?</h2>
        <p className="card-text">See who has already looked at this and what they decided.</p>
        <Button variant="secondary" onClick={show}>
          Show approval progress
        </Button>
      </section>
    );
  }

  const steps = data?.steps ?? [];

  return (
    <section className="card" aria-live="polite">
      <h2 className="card-title">Who has seen this?</h2>
      {loading && <p className="card-text">Loading…</p>}
      <Alert kind="error">{error}</Alert>

      {data?.instance && (
        <p className="card-text">
          Right now: <strong>{statusLabel(data.instance.status)}</strong>
        </p>
      )}

      {steps.length > 0 && (
        <ol className="progress">
          {steps.map((s, i) => {
            const state = String(s.status || "").toLowerCase();
            const done = state === "approved" || state === "completed";
            return (
              <li key={s.step_key ?? i} className={done ? "progress-done" : ""}>
                <span className="progress-mark" aria-hidden="true">
                  {done ? "✓" : i + 1}
                </span>
                <span>
                  {humanize(s.step_key) || `Step ${i + 1}`}
                  {s.status ? ` — ${statusLabel(s.status)}` : " — Not reached yet"}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {history.length > 0 && (
        <>
          <h3 className="section-title" style={{ fontSize: "1.2rem" }}>
            What has happened so far
          </h3>
          <ul className="feed">
            {history.map((h, i) => (
              <li key={i} className="feed-item">
                <span className="feed-dot" aria-hidden="true" />
                <div>
                  <p className="feed-text">{[h.actor_name, humanize(h.action)].filter(Boolean).join(": ")}</p>
                  {h.comment && <p className="card-text">“{h.comment}”</p>}
                  <p className="feed-time">{timeAgo(h.created_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {!loading && !error && history.length === 0 && steps.length === 0 && <p className="card-text">Nothing has been recorded yet.</p>}
    </section>
  );
}