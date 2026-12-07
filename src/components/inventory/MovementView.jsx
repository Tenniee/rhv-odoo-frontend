// frontend/src/components/inventory/MovementView.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { movementOf, movementStatus, qtyText } from "@/lib/inventory";
import { humanize, shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextArea from "@/components/ui/TextArea";

const CONFIG = {
  other: {
    title: "Stock change",
    path: "movements",
    confirm: "",
    confirming: "",
    explain: "",
    done: "",
  },
  receipt: {
    title: "Goods received",
    path: "receipts",
    confirm: "Confirm and add to stock",
    confirming: "Adding to stock…",
    explain: "Nothing has changed in stock yet. If everything above is correct, press the button to add it to stock.",
    done: "Done. The items have been added to stock.",
  },
  issue: {
    title: "Stock issued",
    path: "issues",
    confirm: "Confirm and take out of stock",
    confirming: "Taking out of stock…",
    explain: "Nothing has changed in stock yet. If everything above is correct, press the button to take it out of stock.",
    done: "Done. The items have been taken out of stock.",
  },
};

// The "check it, then confirm it" screen for a receipt or an issue.
export default function MovementView({ kind, id }) {
  const cfg = CONFIG[kind];
  const { data, loading, error, reload } = useGet(`/inventory/${cfg.path}/${id}`);
  const m = data ? movementOf(data) : null;
  const status = movementStatus(m?.status, kind);

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [undoing, setUndoing] = useState(false); // showing the "why?" box
  const [reason, setReason] = useState("");

  async function post() {
    if (saving) return;
    setSaving(true);
    setActionError("");
    try {
      const result = await apiFetch(`/inventory/${cfg.path}/${id}/post`, { method: "POST" });
      setMessage(result?.message || cfg.done);
      await reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function reverse() {
    if (saving) return;
    if (!reason.trim()) {
      setActionError("Please write a short reason before you undo this.");
      return;
    }
    setSaving(true);
    setActionError("");
    try {
      const result = await apiFetch(`/inventory/movements/${id}/reverse`, {
        method: "POST",
        body: { reason: reason.trim() },
      });
      setMessage(result?.message || "Done. This has been undone and stock is back as it was.");
      setUndoing(false);
      setReason("");
      await reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const isDraft = m && status.tone === "blue" && kind !== "other";
  const isPosted = m && (m.status === "posted" || m.status === "completed") && !m.type.includes("revers");

  return (
    <main className="page page-wide">
      <Link href="/inventory/history" className="back-link">
        <span aria-hidden="true">←</span> Stock history
      </Link>

      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {m && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{kind === "other" && m.type ? humanize(m.type) : cfg.title}</h1>
            <p>
              <span className={`status status-${status.tone}`}>{status.label}</span>
            </p>
          </header>

          <Alert kind="success">{message}</Alert>

          <section className="card">
            <h2 className="card-title">Please check these details</h2>
            <dl className="detail-list">
              {m.location && (
                <div>
                  <dt>Store</dt>
                  <dd>{m.location}</dd>
                </div>
              )}
              {m.reference && (
                <div>
                  <dt>Note</dt>
                  <dd>{m.reference}</dd>
                </div>
              )}
              {m.number && (
                <div>
                  <dt>Number</dt>
                  <dd>{m.number}</dd>
                </div>
              )}
              {m.createdAt && (
                <div>
                  <dt>Date</dt>
                  <dd>{shortDate(m.postedAt || m.createdAt)}</dd>
                </div>
              )}
            </dl>

            <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
              Items
            </h3>
            <ul className="review-lines">
              {m.lines.map((l, i) => (
                <li key={i}>
                  <span className="result-label">{l.name}</span>
                  <span className="stock-qty">{qtyText(l.quantity, l.unit)}</span>
                  {(l.batch || l.cost != null) && (
                    <span className="result-type">
                      {[l.batch ? `Batch ${l.batch}` : "", l.cost != null ? `₦${l.cost.toLocaleString("en-NG")} each` : ""]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {isDraft && (
            <section className="card review-box">
              <h2 className="card-title">Is everything correct?</h2>
              <p className="card-text">{cfg.explain}</p>
              <Alert kind="error">{actionError}</Alert>
              <div className="decision-buttons">
                <Button onClick={post} loading={saving} loadingText={cfg.confirming}>
                  {cfg.confirm}
                </Button>
                <Link href="/inventory" className="btn btn-secondary">
                  Not now
                </Link>
              </div>
            </section>
          )}

          {isPosted && (
            <section className="card">
              <h2 className="card-title">Made a mistake?</h2>
              {!undoing ? (
                <>
                  <p className="card-text">You can undo this. Stock will go back to how it was before.</p>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setMessage("");
                        setUndoing(true);
                      }}
                    >
                      Undo this
                    </Button>
                  </div>
                </>
              ) : (
                <div className="review-box-inline">
                  <p className="review-line">You are about to undo this {kind === "receipt" ? "receipt" : kind === "issue" ? "issue" : "stock change"}.</p>
                  <TextArea
                    label="Why are you undoing it? (needed)"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    disabled={saving}
                  />
                  <Alert kind="error">{actionError}</Alert>
                  <div className="decision-buttons">
                    <Button onClick={reverse} loading={saving} loadingText="Undoing…">
                      Yes, undo it
                    </Button>
                    <Button variant="secondary" onClick={() => setUndoing(false)} disabled={saving}>
                      Go back
                    </Button>
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}