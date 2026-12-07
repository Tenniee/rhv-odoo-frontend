// frontend/src/app/(erp)/inventory/history/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { itemsOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import LedgerList from "@/components/inventory/LedgerList";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";

export default function StockHistoryPage() {
  const [locationId, setLocationId] = useState("");
  const { options } = useOptions("/locations");
  const { data, loading, error, reload } = useGet(
    `/inventory/ledger${locationId ? `?location_id=${locationId}` : ""}`
  );

  return (
    <main className="page page-wide">
      <Link href="/inventory" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>

      <header className="home-hello">
        <h1 className="page-title">Stock history</h1>
        <p className="home-date">Everything that went into or out of the Store, newest first.</p>
      </header>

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

      {loading && !data && <div className="skeleton" aria-hidden="true" />}

      {data && (
        <section className="card">
          <LedgerList rows={itemsOf(data)} />
        </section>
      )}
    </main>
  );
}