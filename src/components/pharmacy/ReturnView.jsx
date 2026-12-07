// frontend/src/components/pharmacy/ReturnView.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { qtyText } from "@/lib/inventory";
import { DISPOSITIONS, returnOf, returnStatus } from "@/lib/pharmacy";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

const dispLabel = (id) => DISPOSITIONS.find((d) => d.id === id)?.label || id;

// A return: count what really came back, say what happens to each item, check, confirm.
export default function ReturnView({ id }) {
  const base = `/pharmacy/returns/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const [rows, setRows] = useState({});
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");

  const r = data ? returnOf(data) : null;
  const status = r ? returnStatus(r.status) : null;

  useEffect(() => {
    if (!r) return;
    setRows(Object.fromEntries(r.lines.map((l) => [l.id, { qty: String(l.quantity), disposition: "restock" }])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const setRow = (lid, patch) => setRows((x) => ({ ...x, [lid]: { ...x[lid], ...patch } }));

  function check() {
    const bad = r.lines.find((l) => rows[l.id]?.qty === "" || !(Number(rows[l.id]?.qty) >= 0));
    if (bad) return setActionError(`Please check the number for “${bad.name}”.`);
    setActionError("");
    setReviewing(true);
  }

  async function confirm() {
    if (saving) return;
    setSaving(true);
    setActionError("");
    try {
      const result = await apiFetch(`${base}/confirm`, {
        method: "POST",
        body: { lines: r.lines.map((l) => ({ line_id: l.id, returned_quantity: Number(rows[l.id].qty), disposition: rows[l.id].disposition })) },
      });
      setMessage(result?.message || "Done. The return has been confirmed.");
      setReviewing(false);
      await reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page page-wide">
      <Link href="/pharmacy/returns" className="back-link">
        <span aria-hidden="true">←</span> All returns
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

      {r && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{r.number}</h1>
            <p>
              <span className={`status status-${status.tone}`}>{status.label}</span>
            </p>
          </header>
          {status.next && (
            <div className="next-step">
              <strong>What happens next:</strong> {status.next}
            </div>
          )}
          <Alert kind="success">{message}</Alert>

          <section className="card">
            <h2 className="card-title">Details</h2>
            <dl className="detail-list">
              {r.issueNumber && (
                <div>
                  <dt>From dispensing</dt>
                  <dd>{r.issueId != null ? <Link href={`/pharmacy/issues/${r.issueId}`}>{r.issueNumber}</Link> : r.issueNumber}</dd>
                </div>
              )}
              {r.location && (
                <div>
                  <dt>Store</dt>
                  <dd>{r.location}</dd>
                </div>
              )}
              {r.reason && (
                <div>
                  <dt>Why</dt>
                  <dd>{r.reason}</dd>
                </div>
              )}
              {r.by && (
                <div>
                  <dt>Written by</dt>
                  <dd>{r.by}</dd>
                </div>
              )}
              {r.createdAt && (
                <div>
                  <dt>Date</dt>
                  <dd>{shortDate(r.createdAt)}</dd>
                </div>
              )}
            </dl>

            <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
              What came back
            </h3>
            {status.stage === "draft" ? (
              !reviewing ? (
                <div className="form-stack">
                  {r.lines.map((l) => (
                    <div key={l.id} className="line-card">
                      <h4 className="line-title">{l.name}</h4>
                      <p className="card-text">
                        Written down: <strong>{qtyText(l.quantity, l.unit)}</strong>
                      </p>
                      <TextField
                        label="How many really came back?"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        value={rows[l.id]?.qty ?? ""}
                        onChange={(e) => setRow(l.id, { qty: e.target.value })}
                      />
                      <SelectField
                        label="What happens to it?"
                        options={DISPOSITIONS.map((d) => ({ id: d.id, label: d.label }))}
                        placeholder="Choose one…"
                        value={rows[l.id]?.disposition ?? "restock"}
                        onChange={(e) => setRow(l.id, { disposition: e.target.value || "restock" })}
                      />
                    </div>
                  ))}
                  <Alert kind="error">{actionError}</Alert>
                  <div>
                    <Button onClick={check}>Check</Button>
                  </div>
                </div>
              ) : (
                <div className="review-box">
                  <h4 className="card-title">Please check before you confirm</h4>
                  <ul className="review-lines">
                    {r.lines.map((l) => {
                      const n = Number(rows[l.id].qty);
                      return (
                        <li key={l.id}>
                          <span className="result-label">{l.name}</span>
                          <span className="stock-qty">{qtyText(n, l.unit)}</span>
                          <span className="result-type">{dispLabel(rows[l.id].disposition)}</span>
                          {n !== l.quantity && <span className="diff-flag">⚠ Written down {l.quantity}, counted {n}</span>}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="card-text">Items marked “put back in stock” are added to stock. The rest are written off.</p>
                  <Alert kind="error">{actionError}</Alert>
                  <div className="decision-buttons">
                    <Button onClick={confirm} loading={saving} loadingText="Saving…">
                      Yes, confirm the return
                    </Button>
                    <Button variant="secondary" onClick={() => setReviewing(false)} disabled={saving}>
                      Go back
                    </Button>
                  </div>
                </div>
              )
            ) : (
              <ul className="review-lines">
                {r.lines.map((l) => (
                  <li key={l.id}>
                    <span className="result-label">{l.name}</span>
                    <span className="stock-qty">{qtyText(l.returned ?? l.quantity, l.unit)}</span>
                    {l.disposition && <span className="result-type">{dispLabel(l.disposition)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}