// frontend/src/components/pharmacy/IssueView.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { qtyText } from "@/lib/inventory";
import { ISSUE_ACTIONS, ISSUE_BY_STAGE, issueOf, issueStatus } from "@/lib/pharmacy";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import ActionPanel, { pickActions } from "@/components/common/ActionPanel";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

// One dispensing record. While it is "prepared", staff type what was
// actually handed over, check it, then confirm. That is when stock changes.
export default function IssueView({ id }) {
  const base = `/pharmacy/issues/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const [message, setMessage] = useState("");
  const [actual, setActual] = useState({});
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const i = data ? issueOf(data) : null;
  const status = i ? issueStatus(i.status) : null;
  const keys = i ? pickActions(i.allowed, status.stage, ISSUE_BY_STAGE, ISSUE_ACTIONS) : [];

  useEffect(() => {
    if (!i) return;
    setActual(Object.fromEntries(i.lines.map((l) => [l.id, String(l.planned)])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function check() {
    const bad = i.lines.find((l) => !(Number(actual[l.id]) >= 0) || actual[l.id] === "");
    if (bad) return setActionError(`Please check the number for “${bad.name}”.`);
    if (i.lines.every((l) => Number(actual[l.id]) === 0)) return setActionError("Nothing is being dispensed. Please type at least one quantity.");
    setActionError("");
    setReviewing(true);
  }

  async function confirm() {
    if (saving) return;
    setSaving(true);
    setActionError("");
    try {
      const result = await apiFetch(`${base}/dispense`, {
        method: "POST",
        body: { lines: i.lines.map((l) => ({ line_id: l.id, product_id: l.productId, quantity: Number(actual[l.id]) })) },
      });
      setMessage(result?.message || "Done. The medicine has been taken out of stock. The sale has gone to Finance as a draft for review.");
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
      <Link href="/pharmacy/issues" className="back-link">
        <span aria-hidden="true">←</span> Previous dispensing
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

      {i && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{i.patient || i.ward || i.number}</h1>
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
              <div>
                <dt>Record</dt>
                <dd>{i.number}</dd>
              </div>
              <div>
                <dt>Given to</dt>
                <dd>{i.type === "ward" ? `Ward: ${i.ward}` : `Patient: ${i.patient || "–"}`}</dd>
              </div>
              {i.patientNumber && (
                <div>
                  <dt>Hospital number</dt>
                  <dd>{i.patientNumber}</dd>
                </div>
              )}
              {i.prescription && (
                <div>
                  <dt>Prescription reference</dt>
                  <dd>{i.prescription}</dd>
                </div>
              )}
              {i.location && (
                <div>
                  <dt>From store</dt>
                  <dd>{i.location}</dd>
                </div>
              )}
              {i.by && (
                <div>
                  <dt>Written by</dt>
                  <dd>{i.by}</dd>
                </div>
              )}
              {i.createdAt && (
                <div>
                  <dt>Date</dt>
                  <dd>{shortDate(i.createdAt)}</dd>
                </div>
              )}
            </dl>

            <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
              Medicines
            </h3>
            {status.stage === "draft" ? (
              !reviewing ? (
                <div className="form-stack">
                  <p className="card-text">Type how many of each were actually handed over.</p>
                  {i.lines.map((l) => (
                    <div key={l.id} className="line-card">
                      <h4 className="line-title">{l.name}</h4>
                      <p className="card-text">
                        Planned: <strong>{qtyText(l.planned, l.unit)}</strong>
                      </p>
                      <TextField
                        label="How many were actually given?"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        value={actual[l.id] ?? ""}
                        onChange={(e) => setActual((a) => ({ ...a, [l.id]: e.target.value }))}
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
                    {i.lines.map((l) => {
                      const n = Number(actual[l.id]);
                      return (
                        <li key={l.id}>
                          <span className="result-label">{l.name}</span>
                          <span className="stock-qty">{qtyText(n, l.unit)}</span>
                          {n !== l.planned && <span className="diff-flag">⚠ Planned {l.planned}, giving {n}</span>}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="card-text">This takes the medicine out of stock. Sales go to Finance as a draft for review.</p>
                  <Alert kind="error">{actionError}</Alert>
                  <div className="decision-buttons">
                    <Button onClick={confirm} loading={saving} loadingText="Taking out of stock…">
                      Yes, confirm and take out of stock
                    </Button>
                    <Button variant="secondary" onClick={() => setReviewing(false)} disabled={saving}>
                      Go back
                    </Button>
                  </div>
                </div>
              )
            ) : (
              <ul className="review-lines">
                {i.lines.map((l) => (
                  <li key={l.id}>
                    <span className="result-label">{l.name}</span>
                    <span className="stock-qty">{qtyText(l.dispensed ?? l.planned, l.unit)}</span>
                    {l.dispensed != null && l.dispensed !== l.planned && <span className="result-type">Planned {l.planned}</span>}
                    {l.batch && <span className="result-type">Batch {l.batch}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ActionPanel
            keys={keys}
            config={ISSUE_ACTIONS}
            base={base}
            subject={i.patient || i.ward || i.number}
            reload={reload}
            onDone={setMessage}
            statusWord={(s) => issueStatus(s).label}
          />
        </>
      )}
    </main>
  );
}