// frontend/src/components/procurement/PurchaseRequestView.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { money } from "@/lib/format";
import { qtyText } from "@/lib/inventory";
import {
  PURCHASE_REQUEST_ACTIONS,
  PURCHASE_REQUEST_BY_STAGE,
  purchaseRequestOf,
  purchaseRequestStatus,
} from "@/lib/procurement";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import ActionPanel, { pickActions } from "@/components/common/ActionPanel";
import HistoryPanel from "@/components/requests/HistoryPanel";
import PurchaseRequestForm from "@/components/procurement/PurchaseRequestForm";
import QuotesPanel from "@/components/procurement/QuotesPanel";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// One purchase request: details, items, supplier quotes and the next step.
export default function PurchaseRequestView({ id }) {
  const base = `/procurement/requests/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);

  const r = data ? purchaseRequestOf(data) : null;
  const status = r ? purchaseRequestStatus(r.status) : null;
  const keys = r ? pickActions(r.allowed, status.stage, PURCHASE_REQUEST_BY_STAGE, PURCHASE_REQUEST_ACTIONS) : [];

  async function saveEdits(body) {
    await apiFetch(base, { method: "PATCH", body });
    setEditing(false);
    setMessage("Your changes have been saved.");
    await reload();
  }

  return (
    <main className="page page-wide">
      <Link href="/procurement/requests" className="back-link">
        <span aria-hidden="true">←</span> All purchase requests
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

          {editing ? (
            <section className="card">
              <h2 className="card-title">Change your request</h2>
              <PurchaseRequestForm
                initial={r}
                submitLabel="Save changes"
                savingLabel="Saving…"
                onSubmit={saveEdits}
                onCancel={() => setEditing(false)}
              />
            </section>
          ) : (
            <>
              <section className="card">
                <h2 className="card-title">Details</h2>
                <dl className="detail-list">
                  {r.department && (
                    <div>
                      <dt>Department</dt>
                      <dd>{r.department}</dd>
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
                  Items to buy
                </h3>
                {r.lines.length === 0 ? (
                  <p className="card-text">No items on this request yet.</p>
                ) : (
                  <ul className="review-lines">
                    {r.lines.map((l, i) => (
                      <li key={l.id ?? i}>
                        <span className="result-label">{l.name}</span>
                        <span className="stock-qty">{qtyText(l.requested, l.unit)}</span>
                        {l.price != null && l.price > 0 && <span className="result-type">About {money(l.price)} each</span>}
                      </li>
                    ))}
                  </ul>
                )}

                {status.stage === "draft" && (
                  <div>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setMessage("");
                        setEditing(true);
                      }}
                    >
                      Change items or details
                    </Button>
                  </div>
                )}
              </section>

              <ActionPanel
                keys={keys}
                config={PURCHASE_REQUEST_ACTIONS}
                base={base}
                subject={r.number}
                reload={reload}
                onDone={setMessage}
                statusWord={(s) => purchaseRequestStatus(s).label}
                permission="procurement.manage"
              />

              {status.stage === "approved" && (
                <QuotesPanel requestId={id} lines={r.lines} reload={reload} onDone={setMessage} />
              )}

              <HistoryPanel id={id} base="/procurement/requests" />
            </>
          )}
        </>
      )}
    </main>
  );
}