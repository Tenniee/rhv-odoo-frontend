// frontend/src/app/(erp)/pharmacy/stock/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { itemsOf } from "@/lib/org";
import { stockRow } from "@/lib/inventory";
import { useGet } from "@/lib/useGet";
import SearchBox from "@/components/search/SearchBox";
import StockCard from "@/components/inventory/StockCard";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function PharmacyStockPage() {
  const [q, setQ] = useState("");
  const { data, loading, error, reload } = useGet(`/pharmacy/stock${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  const rows = itemsOf(data);

  return (
    <main className="page page-wide">
      <Link href="/pharmacy" className="back-link">
        <span aria-hidden="true">←</span> Pharmacy
      </Link>
      <header className="home-hello">
        <h1 className="page-title">Pharmacy stock</h1>
        <p className="home-date">Tap an item to see its batches and expiry dates.</p>
      </header>

      <SearchBox big value={q} onSearch={setQ} loading={loading} placeholder="Type the name of a medicine" />

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {loading && rows.length === 0 && !error && <div className="skeleton" aria-hidden="true" />}
      {!loading && !error && rows.length === 0 && (
        <div className="card">
          <h2 className="card-title">No stock found</h2>
          <p className="card-text">{q ? "Try a different name." : "Nothing is in the pharmacy yet."}</p>
        </div>
      )}
      {rows.length > 0 && (
        <div className="result-list">
          {rows.map((r, i) => {
            const s = stockRow(r);
            return <StockCard key={`${s.id}-${i}`} row={r} href={s.id != null ? `/pharmacy/stock/${s.id}` : undefined} />;
          })}
        </div>
      )}
    </main>
  );
}