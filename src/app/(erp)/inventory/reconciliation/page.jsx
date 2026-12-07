// frontend/src/app/(erp)/inventory/reconciliation/page.jsx
"use client";

import Link from "next/link";
import { itemsOf } from "@/lib/org";
import { facts, qtyText, stockRow } from "@/lib/inventory";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// Read-only: shows where the stock records do not agree with each other.
export default function ReconciliationPage() {
  const { data, loading, error, reload } = useGet("/inventory/reconciliation");
  const rows = itemsOf(data);

  return (
    <main className="page page-wide">
      <Link href="/inventory" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>

      <header className="home-hello">
        <h1 className="page-title">Check the books</h1>
        <p className="home-date">This compares the different stock records. Anything listed here needs a look.</p>
      </header>

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {loading && !data && <div className="skeleton" aria-hidden="true" />}

      {data && rows.length === 0 && (
        <div className="card">
          <h2 className="card-title">Everything agrees 🎉</h2>
          <p className="card-text">No differences were found between the stock records.</p>
        </div>
      )}

      {rows.length > 0 && (
        <div className="task-list">
          {rows.map((r, i) => (
            <div key={r.id ?? i} className="task-card task-card-static">
              <h3 className="task-card-title">{stockRow(r).name}</h3>
              <dl className="task-facts">
                {[
                  ["What the stock records say", r.summary_on_hand],
                  ["What the movements add up to", r.ledger_on_hand],
                  ["Difference", r.discrepancy],
                ]
                  .filter(([, v]) => v != null)
                  .map(([label, v]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{qtyText(v, "")}</dd>
                    </div>
                  ))}
                {facts(r, ["product_name", "name", "summary_on_hand", "ledger_on_hand", "discrepancy", "sku"]).map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}