// frontend/src/components/requests/HistoryPanel.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { itemsOf, relatedName } from "@/lib/org";
import { timeAgo } from "@/lib/format";
import { humanize } from "@/lib/tasks";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// "Who did what, and when." Only loaded when asked for.
export default function HistoryPanel({ id, base = "/stock-requests" }) {
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function show() {
    setLoading(true);
    setError("");
    try {
      setRows(itemsOf(await apiFetch(`${base}/${id}/history`)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <h2 className="card-title">What has happened so far</h2>

      {rows === null ? (
        <>
          <p className="card-text">See who has looked at this request and what they decided.</p>
          <Alert kind="error">{error}</Alert>
          <div>
            <Button variant="secondary" onClick={show} loading={loading} loadingText="Loading…">
              Show history
            </Button>
          </div>
        </>
      ) : rows.length === 0 ? (
        <p className="card-text">Nothing has been recorded yet.</p>
      ) : (
        <ul className="feed">
          {rows.map((h, i) => {
            const who = h.actor_name || relatedName(h, "actor") || relatedName(h, "user") || h.user_name;
            return (
              <li key={h.id ?? i} className="feed-item">
                <span className="feed-dot" aria-hidden="true" />
                <div>
                  <p className="feed-text">
                    {h.details?.auto_approved
                      ? "Approved automatically, because the person who asked can approve for this department"
                      : [who, humanize(String(h.action || h.event || h.status || "").split(".").pop())].filter(Boolean).join(": ")}
                  </p>
                  {(h.comment || h.note || h.details?.reason) && <p className="card-text">“{h.comment || h.note || h.details.reason}”</p>}
                  <p className="feed-time">{timeAgo(h.occurred_at || h.created_at || h.timestamp)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}