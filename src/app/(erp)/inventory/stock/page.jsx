// frontend/src/app/(erp)/inventory/stock/page.jsx
"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { itemsOf } from "@/lib/org";
import { stockRow } from "@/lib/inventory";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import SearchBox from "@/components/search/SearchBox";
import StockCard from "@/components/inventory/StockCard";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";

const VIEWS = [
  { key: "all", label: "All stock", endpoint: "/inventory/stock" },
  { key: "low", label: "Running low", endpoint: "/inventory/low-stock" },
  { key: "expiring", label: "Expiring soon", endpoint: "/inventory/expiring" },
];

function StockBrowser() {
  const router = useRouter();
  const params = useSearchParams();
  const view = VIEWS.find((v) => v.key === params.get("view")) || VIEWS[0];

  const [q, setQ] = useState("");
  const [locationId, setLocationId] = useState("");
  const { options } = useOptions("/locations");

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (locationId) query.set("location_id", locationId);
  const url = `${view.endpoint}${query.toString() ? `?${query}` : ""}`;

  const { data, loading, error, reload } = useGet(url);
  const rows = itemsOf(data);

  function pick(key) {
    router.replace(key === "all" ? "/inventory/stock" : `/inventory/stock?view=${key}`);
  }

  return (
    <main className="page page-wide">
      <Link href="/inventory" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>

      <header className="home-hello">
        <h1 className="page-title">Check stock</h1>
        <p className="home-date">Tap an item to see where it is kept.</p>
      </header>

      <div className="tabs" role="tablist" aria-label="Which stock to show">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={view.key === v.key}
            className={`tab ${view.key === v.key ? "tab-on" : ""}`}
            onClick={() => pick(v.key)}
          >
            {v.label}
          </button>
        ))}
      </div>

      <SearchBox big value={q} onSearch={setQ} loading={loading} placeholder="Type the name of an item" />

      <SelectField
        label="Which store?"
        placeholder="All stores"
        options={options}
        value={locationId}
        onChange={(e) => setLocationId(e.target.value)}
      />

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
          <h2 className="card-title">
            {view.key === "low"
              ? "Nothing is running low 🎉"
              : view.key === "expiring"
              ? "Nothing is close to expiring 🎉"
              : "No stock found"}
          </h2>
          <p className="card-text">
            {q || locationId ? "Try a different name or store." : "When items are received they will appear here."}
          </p>
        </div>
      )}

      {rows.length > 0 && (
        <div className="result-list">
          {rows.map((r, i) => {
            const s = stockRow(r);
            return <StockCard key={`${s.id}-${s.batch ?? ""}-${s.location ?? ""}-${i}`} row={r} href={s.id != null ? `/inventory/stock/${s.id}` : undefined} />;
          })}
        </div>
      )}
    </main>
  );
}

// useSearchParams must sit inside Suspense in the Next.js app router.
export default function StockPage() {
  return (
    <Suspense fallback={<div className="page page-wide"><div className="skeleton" aria-hidden="true" /></div>}>
      <StockBrowser />
    </Suspense>
  );
}