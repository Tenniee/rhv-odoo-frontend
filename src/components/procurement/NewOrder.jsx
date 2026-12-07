// frontend/src/components/procurement/NewOrder.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { itemsOf } from "@/lib/org";
import { purchaseRequestOf, quoteOf } from "@/lib/procurement";
import { useOptions } from "@/lib/useOptions";
import LineEditor, { newLine } from "@/components/inventory/LineEditor";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";

// Make a purchase order. With ?request=ID it starts from an approved purchase
// request: the chosen supplier and the items are filled in for you.
export default function NewOrder() {
  const router = useRouter();
  const requestId = useSearchParams().get("request");
  const suppliers = useOptions("/suppliers");

  const [supplierId, setSupplierId] = useState("");
  const [skipped, setSkipped] = useState(0);
  const [lines, setLines] = useState([newLine()]);
  const [loading, setLoading] = useState(Boolean(requestId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!requestId) return;
    let alive = true;
    (async () => {
      try {
        const [req, quotes] = await Promise.all([
          apiFetch(`/procurement/requests/${requestId}`),
          apiFetch(`/procurement/requests/${requestId}/quotations`).catch(() => []),
        ]);
        if (!alive) return;
        const r = purchaseRequestOf(req);
        const chosen = itemsOf(quotes).map(quoteOf).find((q) => q.selected);
        // The price the supplier quoted for each item, if there is a chosen quote.
        let quoted = {};
        if (chosen) {
          setSupplierId(String(chosen.supplierId ?? ""));
          const detail = await apiFetch(`/procurement/quotations/${chosen.id}`).catch(() => null);
          for (const l of detail?.lines ?? []) if (l.purchase_request_line_id) quoted[l.purchase_request_line_id] = l.unit_price;
        }
        // Items outside the catalogue cannot be received into stock, so they are left out here.
        const usable = r.lines.filter((l) => l.productId);
        setSkipped(r.lines.length - usable.length);
        if (usable.length)
          setLines(
            usable.map((l) => {
              const price = quoted[l.id] ?? l.price;
              return {
                ...newLine(),
                requestLineId: l.id,
                product: { id: l.productId, name: l.name, unit: l.unit, unitId: l.unitId },
                quantity: String(l.requested),
                unit_price: price != null ? String(price) : "",
              };
            })
          );
      } catch (err) {
        if (alive) setError(err.message);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [requestId]);

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    if (!supplierId) return setError("Please choose the supplier.");
    const filled = lines.filter((l) => l.product);
    if (filled.length === 0) return setError("Please choose at least one item.");
    const noUnit = filled.find((l) => !l.product.unitId);
    if (noUnit) return setError(`“${noUnit.product.name}”: please choose this item again so its unit is picked up.`);
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) return setError(`Please type how many “${bad.product.name}” to order. It must be more than zero.`);
    const noPrice = filled.find((l) => !(Number(l.unit_price) > 0));
    if (noPrice) return setError(`Please type the price of one “${noPrice.product.name}”.`);

    setSaving(true);
    setError("");
    try {
      const body = {
        supplier_id: supplierId,
        lines: filled.map((l) => ({
          product_id: l.product.id,
          unit_id: l.product.unitId,
          ordered_qty: Number(l.quantity),
          unit_price: Number(l.unit_price),
          ...(l.requestLineId ? { purchase_request_line_id: l.requestLineId } : {}),
        })),
      };
      const res = await apiFetch("/procurement/purchase-orders", { method: "POST", body });
      const id = res?.id;
      router.push(id != null ? `/procurement/orders/${id}` : "/procurement/orders");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href={requestId ? `/procurement/requests/${requestId}` : "/procurement/orders"} className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">New purchase order</h1>
      <section className="card">
        <p className="card-text">It is saved as a draft first, so you can check it before it is approved.</p>
        {loading ? (
          <div className="skeleton" aria-hidden="true" />
        ) : (
          <form className="form-stack" onSubmit={submit} noValidate>
            <SelectField
              label="Which supplier?"
              options={suppliers.options}
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              disabled={saving}
            />
            {skipped > 0 && (
              <Alert kind="error">{`${skipped} item${skipped === 1 ? "" : "s"} on the request ${skipped === 1 ? "is" : "are"} not in the catalogue, so ${skipped === 1 ? "it was" : "they were"} left out. Add ${skipped === 1 ? "it" : "them"} to the catalogue first.`}</Alert>
            )}

            <h2 className="section-title">What are we ordering?</h2>
            <LineEditor lines={lines} setLines={setLines} showBatch={false} showPrice disabled={saving} />

            <Alert kind="error">{suppliers.error}</Alert>
            <Alert kind="error">{error}</Alert>
            <div className="decision-buttons">
              <Button type="submit" loading={saving} loadingText="Saving…">
                Save draft order
              </Button>
              <Button variant="secondary" onClick={() => router.back()} disabled={saving}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}