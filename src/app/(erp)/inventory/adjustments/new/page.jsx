
// frontend/src/app/(erp)/inventory/adjustments/new/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { recordOf } from "@/lib/org";
import { useOptions } from "@/lib/useOptions";
import BatchSelect from "@/components/inventory/BatchSelect";
import ProductPicker from "@/components/inventory/ProductPicker";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

const newLine = () => ({ key: Math.random().toString(36).slice(2), product: null, way: "remove", quantity: "", batch_id: "" });

export default function NewAdjustmentPage() {
  const router = useRouter();
  const stores = useOptions("/locations");
  const [store, setStore] = useState("");
  const [reason, setReason] = useState("");
  const [lines, setLines] = useState(() => [newLine()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!store) return setError("Please choose which store this is for.");
    if (reason.trim().length < 3) return setError("Please write why the stock is being corrected.");
    const filled = lines.filter((l) => l.product);
    if (filled.length === 0) return setError("Please choose at least one item.");
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) return setError(`Please type how many “${bad.product.name}”. It must be more than zero.`);
    const seen = new Set();
    for (const l of filled) {
      const k = `${l.product.id}|${l.batch_id || ""}`;
      if (seen.has(k)) return setError(`“${l.product.name}” is on the list twice. Please keep it once.`);
      seen.add(k);
    }

    setSaving(true);
    setError("");
    try {
      const res = recordOf(
        await apiFetch("/inventory/adjustments", {
          method: "POST",
          body: {
            location_id: store,
            reason: reason.trim(),
            lines: filled.map((l) => ({
              product_id: l.product.id,
              ...(l.batch_id ? { batch_id: l.batch_id } : {}),
              quantity_delta: l.way === "remove" ? -Number(l.quantity) : Number(l.quantity),
            })),
          },
        })
      );
      router.push(res?.id ? `/inventory/adjustments/${res.id}` : "/inventory/adjustments");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href="/inventory/adjustments" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">Correct stock</h1>
      <form className="card form-stack" onSubmit={submit} noValidate>
        <p className="card-text">
          Use this when stock was lost, damaged, expired or found. It is saved first. A manager must approve it before the stock changes.
        </p>
        <SelectField label="Which store? (needed)" options={stores.options} value={store} onChange={(e) => setStore(e.target.value)} disabled={saving} />
        <TextArea label="Why is the stock being corrected? (needed)" value={reason} onChange={(e) => setReason(e.target.value)} disabled={saving} />

        <h2 className="section-title">Items</h2>
        <div className="lines">
          {lines.map((l, i) => (
            <div key={l.key} className="line-card">
              <div className="line-head">
                <h3 className="line-title">Item {i + 1}</h3>
                {lines.length > 1 && (
                  <Button variant="secondary" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} disabled={saving}>
                    Remove
                  </Button>
                )}
              </div>
              <ProductPicker stockOnly value={l.product} onChange={(product) => update(l.key, { product, batch_id: "" })} />
              {l.product && (
                <>
                  <SelectField
                    label="What happened?"
                    placeholder="Choose one…"
                    options={[
                      { id: "remove", label: "Some is missing, damaged or expired (take away)" },
                      { id: "add", label: "Extra was found (add)" },
                    ]}
                    value={l.way}
                    onChange={(e) => update(l.key, { way: e.target.value || "remove" })}
                    disabled={saving}
                  />
                  <TextField
                    label={`How many?${l.product.unit ? ` (${l.product.unit})` : ""}`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={l.quantity}
                    onChange={(e) => update(l.key, { quantity: e.target.value })}
                    disabled={saving}
                  />
                  <BatchSelect
                    productId={l.product.id}
                    locationId={store}
                    unit={l.product.unit}
                    value={l.batch_id}
                    onChange={(batch_id) => update(l.key, { batch_id })}
                    disabled={saving}
                  />
                </>
              )}
            </div>
          ))}
          <div>
            <Button variant="secondary" onClick={() => setLines((ls) => [...ls, newLine()])} disabled={saving}>
              + Add another item
            </Button>
          </div>
        </div>

        <Alert kind="error">{stores.error}</Alert>
        <Alert kind="error">{error}</Alert>
        <div className="decision-buttons">
          <Button type="submit" loading={saving} loadingText="Saving…">
            Save for approval
          </Button>
          <Button variant="secondary" onClick={() => router.push("/inventory/adjustments")} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </main>
  );
}