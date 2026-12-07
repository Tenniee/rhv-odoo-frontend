// frontend/src/components/procurement/OrderView.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { money } from "@/lib/format";
import { qtyText } from "@/lib/inventory";
import { ORDER_ACTIONS, ORDER_BY_STAGE, orderOf, orderStatus } from "@/lib/procurement";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import ActionPanel, { pickActions } from "@/components/common/ActionPanel";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function OrderView({ id }) {
  const base = `/procurement/purchase-orders/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const [message, setMessage] = useState("");

  const o = data ? orderOf(data) : null;
  const status = o ? orderStatus(o.status, o.stillDue) : null;
  const keys = o ? pickActions(o.allowed, status.stage, ORDER_BY_STAGE, ORDER_ACTIONS) : [];
  const canReceive = status && ["issued", "partial"].includes(status.stage);

  return (
    <main className="page page-wide">
      <Link href="/procurement/orders" className="back-link">
        <span aria-hidden="true">←</span> All purchase orders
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

      {o && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{o.number}</h1>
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
              {o.supplier && (
                <div>
                  <dt>Supplier</dt>
                  <dd>{o.supplier}</dd>
                </div>
              )}
              {o.createdAt && (
                <div>
                  <dt>Date</dt>
                  <dd>{shortDate(o.createdAt)}</dd>
                </div>
              )}
              {o.expectedDate && (
                <div>
                  <dt>Expected delivery</dt>
                  <dd>{shortDate(o.expectedDate)}</dd>
                </div>
              )}
              {o.total != null && (
                <div>
                  <dt>Total</dt>
                  <dd>{money(o.total)}</dd>
                </div>
              )}
              {o.notes && (
                <div>
                  <dt>Notes</dt>
                  <dd>{o.notes}</dd>
                </div>
              )}
              {o.requestId && (
                <div>
                  <dt>From request</dt>
                  <dd>
                    <Link href={`/procurement/requests/${o.requestId}`}>Open the purchase request</Link>
                  </dd>
                </div>
              )}
            </dl>

            <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
              Items ordered
            </h3>
            <ul className="review-lines">
              {o.lines.map((l, i) => (
                <li key={l.id ?? i}>
                  <span className="result-label">{l.name}</span>
                  <span className="stock-qty">{qtyText(l.ordered, l.unit)}</span>
                  <span className="result-type">
                    {l.price != null ? `${money(l.price)} each · ` : ""}
                    {l.received > 0 ? `Received so far: ${l.received}` : "Nothing received yet"}
                  </span>
                </li>
              ))}
            </ul>

            {canReceive && (
              <div>
                <Link href={`/procurement/receipts/new?order=${id}`} className="btn btn-primary">
                  Record goods received
                </Link>
              </div>
            )}
          </section>

          <ActionPanel
            keys={keys}
            config={ORDER_ACTIONS}
            base={base}
            subject={`${o.number}${o.supplier ? ` from ${o.supplier}` : ""}`}
            reload={reload}
            onDone={setMessage}
            statusWord={(s) => orderStatus(s).label}
          />
        </>
      )}
    </main>
  );
}