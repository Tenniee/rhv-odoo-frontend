// frontend/src/app/(erp)/inventory/counts/new/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { recordOf } from "@/lib/org";
import { useOptions } from "@/lib/useOptions";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";

export default function NewCountPage() {
  const router = useRouter();
  const stores = useOptions("/locations");
  const [store, setStore] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function start(event) {
    event.preventDefault();
    if (saving) return;
    if (!store) return setError("Please choose which store you are counting.");
    setSaving(true);
    setError("");
    try {
      const res = recordOf(await apiFetch("/inventory/counts", { method: "POST", body: { location_id: store } }));
      router.push(res?.id ? `/inventory/counts/${res.id}` : "/inventory/counts");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href="/inventory/counts" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">Start a stock count</h1>
      <form className="card form-stack" onSubmit={start} noValidate>
        <p className="card-text">
          We will list every item the records say is in the store. You then type what you really counted on the shelves.
        </p>
        <SelectField label="Which store are you counting? (needed)" options={stores.options} value={store} onChange={(e) => setStore(e.target.value)} disabled={saving} />
        <Alert kind="error">{stores.error}</Alert>
        <Alert kind="error">{error}</Alert>
        <div className="decision-buttons">
          <Button type="submit" loading={saving} loadingText="Starting…">
            Start counting
          </Button>
          <Button variant="secondary" onClick={() => router.push("/inventory/counts")} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </main>
  );
}