// frontend/src/app/(erp)/procurement/shortages/page.jsx
"use client";

import Link from "next/link";
import { itemsOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

const n = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

// Items on approved purchase requests that are not yet covered by a purchase order.
export default function ShortagesPage() {
  const { data, loading, error, reload } = useGet("/procurement/shortages");
  const rows = itemsOf(data || []);

  return (
    <main className="page page-wide">
      <Link href="/procurement" className="back-link">
        <span aria-hidden="true">←</span> Purchasing
      </Link>
      <h1 className="page-title">Still to order</h1>
      <p className="card-text">Items that were approved to buy, but are not on a purchase order yet.</p>

      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {data && rows.length === 0 && (
        <div className="card">
          <h2 className="card-title">Nothing left to order</h2>
          <p className="card-text">Every approved item is on a purchase order. 🎉</p>
        </div>
      )}

      <ul className="result-list">
        {rows.map((r, i) => {
          const needed = n(r.quantity);
          const onOrder = n(r.sourced_quantity) ?? 0;
          const missing = n(r.shortage_quantity);
          const inner = (
            <>
              <span className="result-text">
                <span className="result-label">{r.item_name || "Item"}</span>
                <span className="result-type">
                  {[r.request_no, needed != null ? `Needed ${needed}, on orders ${onOrder}` : ""].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="stock-qty">{missing != null ? `${missing} to order` : ""}</span>
            </>
          );
          return (
            <li key={r.request_line_id ?? i}>
              {r.request_id ? (
                <Link href={`/procurement/requests/${r.request_id}`} className="result-card">
                  {inner}
                </Link>
              ) : (
                <div className="result-card result-card-static">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}