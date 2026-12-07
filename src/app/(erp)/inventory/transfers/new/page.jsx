// frontend/src/app/(erp)/inventory/transfers/new/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { recordOf } from "@/lib/org";
import { useOptions } from "@/lib/useOptions";
import LineEditor, { newLine } from "@/components/inventory/LineEditor";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";

export default function NewTransferPage() {
  const router = useRouter();
  const stores = useOptions("/locations");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [lines, setLines] = useState(() => [newLine()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!from || !to) return setError("Please choose the store the items are leaving and the store they are going to.");
    if (from === to) return setError("The two stores must be different.");
    const filled = lines.filter((l) => l.product);
    if (filled.length === 0) return setError("Please choose at least one item.");
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) return setError(`Please type how many “${bad.product.name}” to move. It must be more than zero.`);

    // One line per item and batch, so repeated ones are added together.
    const merged = new Map();
    for (const l of filled) {
      const batch = l.batch_id || "";
      const k = `${l.product.id}|${batch}`;
      if (merged.has(k)) merged.get(k).quantity += Number(l.quantity);
      else merged.set(k, { product_id: l.product.id, ...(batch ? { batch_id: batch } : {}), quantity: Number(l.quantity) });
    }

    setSaving(true);
    setError("");
    try {
      const res = recordOf(
        await apiFetch("/inventory/transfers", {
          method: "POST",
          body: { source_location_id: from, destination_location_id: to, lines: [...merged.values()] },
        })
      );
      router.push(res?.id ? `/inventory/transfers/${res.id}` : "/inventory/transfers");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href="/inventory/transfers" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">Move stock</h1>
      <form className="card form-stack" onSubmit={submit} noValidate>
        <p className="card-text">
          Choose where the items are leaving from and where they are going. On the next screen you will send them. The other store then confirms it received them.
        </p>
        <SelectField label="Moving FROM which store? (needed)" options={stores.options} value={from} onChange={(e) => setFrom(e.target.value)} disabled={saving} />
        <SelectField
          label="Moving TO which store? (needed)"
          options={stores.options.filter((o) => String(o.id) !== from)}
          value={to}
          onChange={(e) => setTo(e.target.value)}
          disabled={saving}
        />

        <h2 className="section-title">Items</h2>
        <LineEditor lines={lines} setLines={setLines} showBatch={false} batchChoice stockOnly locationId={from} disabled={saving} />

        <Alert kind="error">{stores.error}</Alert>
        <Alert kind="error">{error}</Alert>
        <div className="decision-buttons">
          <Button type="submit" loading={saving} loadingText="Saving…">
            Save and check
          </Button>
          <Button variant="secondary" onClick={() => router.push("/inventory/transfers")} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </main>
  );
}