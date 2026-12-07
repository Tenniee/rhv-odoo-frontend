// frontend/src/app/(erp)/inventory/adjustments/[id]/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { docStatus, numberOf } from "@/lib/docs";
import { qtyText } from "@/lib/inventory";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import ConfirmBox from "@/components/admin/ConfirmBox";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function AdjustmentPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useGet(`/inventory/adjustments/${id}`);
  const stores = useOptions("/locations");
  const [message, setMessage] = useState("");

  const a = data?.adjustment;
  const lines = data?.lines || [];
  const status = a ? docStatus("adjustment", a.status) : null;
  const store = a ? stores.options.find((o) => String(o.id) === String(a.location_id))?.label || "" : "";
  const done = async (m) => {
    setMessage(m);
    await reload();
  };

  return (
    <main className="page page-wide">
      <Link href="/inventory/adjustments" className="back-link">
        <span aria-hidden="true">←</span> All corrections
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

      {a && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{a.adjustment_no || "Stock correction"}</h1>
            <p>
              <span className={`status status-${status.tone}`}>{status.label}</span>
            </p>
          </header>
          <Alert kind="success">{message}</Alert>

          <section className="card">
            <h2 className="card-title">Please check these details</h2>
            <dl className="detail-list">
              {store && (
                <div>
                  <dt>Store</dt>
                  <dd>{store}</dd>
                </div>
              )}
              <div>
                <dt>Why</dt>
                <dd>{a.reason}</dd>
              </div>
            </dl>
            <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
              Items
            </h3>
            <ul className="review-lines">
              {lines.map((l) => {
                const d = numberOf(l.quantity_delta) ?? 0;
                return (
                  <li key={l.id}>
                    <span className="result-label">{l.product_name}</span>
                    <span className={`stock-qty ledger-change ${d > 0 ? "up" : "down"}`}>
                      {d > 0 ? "+" : ""}
                      {qtyText(d, "")}
                    </span>
                    {l.batch_no && <span className="result-type">Batch {l.batch_no}</span>}
                  </li>
                );
              })}
            </ul>
          </section>

          {a.status === "draft" && (
            <section className="card">
              <h2 className="card-title">Approve this correction?</h2>
              <p className="card-text">Nothing has changed in stock yet. Approving only says it is allowed.</p>
              <ConfirmBox
                button="Approve"
                variant="primary"
                explain="You are saying this correction is allowed. Stock will not change until it is applied."
                details={[["Store", store || "–"], ["Why", a.reason]]}
                confirm="Yes, approve it"
                saving="Approving…"
                onConfirm={async () => {
                  await apiFetch(`/inventory/adjustments/${id}/approve`, { method: "POST" });
                  return "Approved. It can now be applied to the stock.";
                }}
                onDone={done}
              />
            </section>
          )}

          {a.status === "approved" && (
            <section className="card">
              <h2 className="card-title">Change the stock now?</h2>
              <p className="card-text">This changes the stock records. It is written in the stock history, where it can be undone.</p>
              <ConfirmBox
                button="Apply to stock"
                variant="primary"
                explain="The stock records will change as shown above."
                details={[["Store", store || "–"], ["Items", String(lines.length)]]}
                confirm="Yes, change the stock"
                saving="Updating…"
                onConfirm={async () => {
                  await apiFetch(`/inventory/adjustments/${id}/apply`, { method: "POST" });
                  return "Done. The stock has been corrected.";
                }}
                onDone={done}
              />
            </section>
          )}

          {a.status === "applied" && a.applied_movement_id && (
            <section className="card">
              <Link href={`/inventory/movements/${a.applied_movement_id}`} className="back-link">
                See the stock change →
              </Link>
            </section>
          )}
        </>
      )}
    </main>
  );
}