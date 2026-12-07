// frontend/src/app/(erp)/pharmacy/stock/[productId]/page.jsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { itemsOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import StockCard from "@/components/inventory/StockCard";
import Alert from "@/components/ui/Alert";

export default function PharmacyBatchesPage() {
  const { productId } = useParams();
  const { data, loading, error } = useGet(`/pharmacy/stock/${productId}/batches`);
  const rows = itemsOf(data?.batches ?? data);
  const name = rows[0]?.product_name || data?.product_name || data?.name || "Batches and expiry dates";

  return (
    <main className="page page-wide">
      <Link href="/pharmacy/stock" className="back-link">
        <span aria-hidden="true">←</span> Pharmacy stock
      </Link>
      <h1 className="page-title">{name}</h1>
      <p className="card-text">Batches and expiry dates. The soonest to expire should be used first.</p>
      <Alert kind="error">{error}</Alert>
      {loading && <div className="skeleton" aria-hidden="true" />}
      {!loading && !error && rows.length === 0 && (
        <div className="card">
          <p className="card-text">No batches have been recorded for this item.</p>
        </div>
      )}
      <div className="result-list">
        {rows.map((r, i) => (
          <StockCard key={r.id ?? i} row={r} />
        ))}
      </div>
    </main>
  );
}