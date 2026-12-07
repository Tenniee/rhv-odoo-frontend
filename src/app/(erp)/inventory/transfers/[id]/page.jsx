// frontend/src/app/(erp)/inventory/transfers/[id]/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { docStatus } from "@/lib/docs";
import { qtyText } from "@/lib/inventory";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import ConfirmBox from "@/components/admin/ConfirmBox";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function TransferPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useGet(`/inventory/transfers/${id}`);
  const stores = useOptions("/locations");
  const [message, setMessage] = useState("");

  const t = data?.transfer;
  const lines = data?.lines || [];
  const nameOf = (sid) => stores.options.find((o) => String(o.id) === String(sid))?.label || "a store";
  const status = t ? docStatus("transfer", t.status) : null;
  const done = async (m) => {
    setMessage(m);
    await reload();
  };

  return (
    <main className="page page-wide">
      <Link href="/inventory/transfers" className="back-link">
        <span aria-hidden="true">←</span> All transfers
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

      {t && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{t.transfer_no || "Transfer"}</h1>
            <p>
              <span className={`status status-${status.tone}`}>{status.label}</span>
            </p>
          </header>
          <Alert kind="success">{message}</Alert>

          <section className="card">
            <h2 className="card-title">Please check these details</h2>
            <dl className="detail-list">
              <div>
                <dt>From</dt>
                <dd>{nameOf(t.source_location_id)}</dd>
              </div>
              <div>
                <dt>To</dt>
                <dd>{nameOf(t.destination_location_id)}</dd>
              </div>
              {t.dispatched_at && (
                <div>
                  <dt>Sent</dt>
                  <dd>{shortDate(t.dispatched_at)}</dd>
                </div>
              )}
              {t.received_at && (
                <div>
                  <dt>Received</dt>
                  <dd>{shortDate(t.received_at)}</dd>
                </div>
              )}
            </dl>
            <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
              Items
            </h3>
            <ul className="review-lines">
              {lines.map((l) => (
                <li key={l.id}>
                  <span className="result-label">{l.product_name}</span>
                  <span className="stock-qty">{qtyText(l.dispatched_qty, "")}</span>
                  {l.batch_no && <span className="result-type">Batch {l.batch_no}</span>}
                </li>
              ))}
            </ul>
          </section>

          {t.status === "draft" && (
            <section className="card">
              <h2 className="card-title">Send the items</h2>
              <p className="card-text">Nothing has left the store yet.</p>
              <ConfirmBox
                button="Send the items now"
                variant="primary"
                explain={`The items will be taken out of ${nameOf(t.source_location_id)} straight away. They are on the way until ${nameOf(t.destination_location_id)} confirms it received them.`}
                details={[["From", nameOf(t.source_location_id)], ["To", nameOf(t.destination_location_id)]]}
                confirm="Yes, send them"
                saving="Sending…"
                onConfirm={async () => {
                  await apiFetch(`/inventory/transfers/${id}/dispatch`, { method: "POST" });
                  return "Done. The items have been taken out of the first store and are on the way.";
                }}
                onDone={done}
              />
            </section>
          )}

          {t.status === "dispatched" && (
            <section className="card">
              <h2 className="card-title">Did the items arrive?</h2>
              <p className="card-text">Check the items above against what you were given, then confirm.</p>
              <ConfirmBox
                button="Yes, we received them"
                variant="primary"
                explain={`The items will be added to the stock of ${nameOf(t.destination_location_id)}.`}
                details={[["Into", nameOf(t.destination_location_id)]]}
                confirm="Yes, add to stock"
                saving="Adding to stock…"
                onConfirm={async () => {
                  await apiFetch(`/inventory/transfers/${id}/receive`, { method: "POST" });
                  return "Done. The items are now in stock at the receiving store.";
                }}
                onDone={done}
              />
            </section>
          )}
        </>
      )}
    </main>
  );
}