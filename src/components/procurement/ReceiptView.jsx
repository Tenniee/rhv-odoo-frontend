// frontend/src/components/procurement/ReceiptView.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  RECEIPT_ACTIONS,
  RECEIPT_BY_STAGE,
  lineDifference,
  receiptOf,
  receiptStatus,
} from "@/lib/procurement";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import ActionPanel, { pickActions } from "@/components/common/ActionPanel";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function ReceiptView({ id }) {
  const base = `/procurement/goods-receipts/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const [message, setMessage] = useState("");

  const g = data ? receiptOf(data) : null;
  const status = g ? receiptStatus(g.status) : null;
  const keys = g ? pickActions(g.allowed, status.stage, RECEIPT_BY_STAGE, RECEIPT_ACTIONS) : [];
  const flagged = g ? g.lines.filter((l) => lineDifference(l)).length : 0;

  return (
    <main className="page page-wide">
      <Link href={g?.orderId ? `/procurement/orders/${g.orderId}` : "/procurement/orders"} className="back-link">
        <span aria-hidden="true">←</span> Back to the order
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

      {g && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{g.number}</h1>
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
              {g.orderNumber && (
                <div>
                  <dt>Order</dt>
                  <dd>{g.orderNumber}</dd>
                </div>
              )}
              {g.supplier && (
                <div>
                  <dt>Supplier</dt>
                  <dd>{g.supplier}</dd>
                </div>
              )}
              {g.location && (
                <div>
                  <dt>Store</dt>
                  <dd>{g.location}</dd>
                </div>
              )}
              {g.reference && (
                <div>
                  <dt>Delivery note</dt>
                  <dd>{g.reference}</dd>
                </div>
              )}
              {g.createdAt && (
                <div>
                  <dt>Date</dt>
                  <dd>{shortDate(g.createdAt)}</dd>
                </div>
              )}
            </dl>

            <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
              Ordered, received and accepted
            </h3>
            {flagged > 0 && (
              <p className="diff-flag">
                ⚠ {flagged} item{flagged === 1 ? " does" : "s do"} not match the order. Check the lines marked below.
              </p>
            )}
            <table className="compare">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Ordered</th>
                  <th>Received</th>
                  <th>Accepted</th>
                  <th>Batch and expiry</th>
                </tr>
              </thead>
              <tbody>
                {g.lines.map((l, i) => {
                  const diff = lineDifference(l);
                  return (
                    <tr key={i} className={diff ? "compare-flag" : ""}>
                      <td data-label="Item">
                        <strong>{l.name}</strong>
                        {diff && <span className="diff-flag">⚠ {diff}</span>}
                      </td>
                      <td data-label="Ordered">{l.ordered ?? "–"}</td>
                      <td data-label="Received">{l.received}</td>
                      <td data-label="Accepted">{l.accepted}</td>
                      <td data-label="Batch and expiry">{l.batchNumber || l.expiryDate ? [l.batchNumber ? `Batch ${l.batchNumber}` : "", l.expiryDate ? `Expires ${shortDate(l.expiryDate)}` : ""].filter(Boolean).join(" · ") : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <ActionPanel
            keys={keys}
            config={RECEIPT_ACTIONS}
            base={base}
            subject={`${g.number}${flagged ? ` (${flagged} difference${flagged === 1 ? "" : "s"})` : ""}`}
            reload={reload}
            onDone={setMessage}
            statusWord={(s) => receiptStatus(s).label}
            permission="procurement.manage"
          />
        </>
      )}
    </main>
  );
}
