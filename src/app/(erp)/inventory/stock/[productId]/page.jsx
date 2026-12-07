// frontend/src/app/(erp)/inventory/stock/[productId]/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { itemsOf } from "@/lib/org";
import { qtyText, stockRow } from "@/lib/inventory";
import { useGet } from "@/lib/useGet";
import StockCard from "@/components/inventory/StockCard";
import LedgerList from "@/components/inventory/LedgerList";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// A section that loads its own data, so one failure does not hide the rest.
function Section({ title, url, empty, children }) {
  const { data, loading, error } = useGet(url);
  const rows = itemsOf(data);
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <Alert kind="error">{error}</Alert>
      {loading && <p className="card-text">Loading…</p>}
      {!loading && !error && rows.length === 0 && <p className="card-text">{empty}</p>}
      {rows.length > 0 && children(rows)}
    </section>
  );
}

export default function ItemStockPage() {
  const { productId } = useParams();
  const summary = useGet(`/inventory/stock/${productId}`);
  const [showHistory, setShowHistory] = useState(false);
  const history = useGet(showHistory ? `/inventory/ledger?product_id=${productId}` : null);

  const product = useGet(`/products/${productId}`);
  const sum = summary.data?.summary ?? summary.data ?? {};
  const places = summary.data?.locations ?? (Array.isArray(summary.data) ? summary.data : itemsOf(summary.data));
  const total = sum.on_hand ?? sum.summary_on_hand ?? (places.length ? places.reduce((t, p) => t + Number(p.on_hand || 0), 0) : null);
  const p = product.data?.product ?? product.data ?? {};
  const name = p.name || sum.product_name || "Item";
  const unit = p.unit_code || sum.unit_code || "";

  return (
    <main className="page page-wide">
      <Link href="/inventory/stock" className="back-link">
        <span aria-hidden="true">←</span> All stock
      </Link>

      {summary.loading && <div className="skeleton" aria-hidden="true" />}
      <Alert kind="error">{summary.error}</Alert>

      {summary.data && (
        <header className="home-hello">
          <h1 className="page-title">{name}</h1>
          {total != null && (
            <p className="stock-total">
              In stock: <strong>{qtyText(total, unit)}</strong>
            </p>
          )}
        </header>
      )}

      <section className="card">
        <h2 className="card-title">Where it is kept</h2>
        {places.length === 0 ? (
          <p className="card-text">This item is not in any store right now.</p>
        ) : (
          <div className="result-list">
            {places.map((r, i) => (
              <StockCard key={r.location_id ?? i} row={{ ...r, product_name: name, unit_code: r.unit_code || unit }} />
            ))}
          </div>
        )}
      </section>

      <Section
        title="Batches and expiry dates"
        url={`/inventory/batches?product_id=${productId}&limit=100`}
        empty="No batches have been recorded for this item."
      >
        {(rows) => (
          <div className="result-list">
            {rows.map((r, i) => (
              <StockCard key={r.id ?? i} row={{ ...r, product_name: name, unit_code: r.unit_code || unit }} />
            ))}
          </div>
        )}
      </Section>

      <section className="card">
        <h2 className="card-title">What has happened to it</h2>
        {!showHistory ? (
          <>
            <p className="card-text">See every time this item went in or out of the Store.</p>
            <div>
              <Button variant="secondary" onClick={() => setShowHistory(true)}>
                Show stock history
              </Button>
            </div>
          </>
        ) : (
          <>
            <Alert kind="error">{history.error}</Alert>
            {history.loading && <p className="card-text">Loading…</p>}
            {history.data && <LedgerList rows={itemsOf(history.data)} showItem={false} />}
          </>
        )}
      </section>
    </main>
  );
}