// frontend/src/components/procurement/NewReceipt.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { lineDifference, orderOf } from "@/lib/procurement";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

// Record a delivery against a purchase order: for each item, how many we
// ordered, how many arrived, and how many were good enough to accept.
export default function NewReceipt() {
  const router = useRouter();
  const orderId = useSearchParams().get("order");
  const { data, loading, error: loadError, reload } = useGet(orderId ? `/procurement/purchase-orders/${orderId}` : null);
  const stores = useOptions("/locations");

  const [store, setStore] = useState("");
  const [rows, setRows] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const order = data ? orderOf(data) : null;
  const due = order ? order.lines.filter((l) => l.ordered - l.received > 0) : [];

  // Start every row at "all of what is still due arrived and was accepted".
  useEffect(() => {
    if (!order) return;
    const start = {};
    order.lines.forEach((l) => {
      const left = Math.max(0, l.ordered - l.received);
      start[l.id] = { received: String(left), accepted: String(left) };
    });
    setRows(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const setRow = (id, patch) => setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } }));

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    if (!store) return setError("Please choose the store the goods are going into.");
    const lines = due.map((l) => ({
      l,
      received: Number(rows[l.id]?.received || 0),
      accepted: Number(rows[l.id]?.accepted || 0),
    }));
    const bad = lines.find((x) => x.received < 0 || x.accepted < 0 || Number.isNaN(x.received + x.accepted));
    if (bad) return setError(`Please check the numbers for “${bad.l.name}”.`);
    const over = lines.find((x) => x.accepted > x.received);
    if (over) return setError(`You cannot accept more “${over.l.name}” than arrived.`);
    const missingBatch = lines.find((x) => x.received > 0 && x.l.batchTracking !== "none" && !rows[x.l.id]?.batch_no?.trim());
    if (missingBatch) return setError(`Enter the supplier’s batch number for “${missingBatch.l.name}”.`);
    const missingExpiry = lines.find((x) => x.received > 0 && x.l.batchTracking === "expiry" && !rows[x.l.id]?.expiry_date);
    if (missingExpiry) return setError(`Enter the expiry date printed on “${missingExpiry.l.name}”.`);
    if (lines.every((x) => x.received === 0)) return setError("Nothing has been entered as received.");

    setSaving(true);
    setError("");
    try {
      const body = {
        purchase_order_id: orderId,
        destination_location_id: store,
        lines: lines
          .filter((x) => x.received > 0)
          .map((x) => ({
            purchase_order_line_id: x.l.id,
            product_id: x.l.productId,
            received_qty: x.received,
            accepted_qty: x.accepted,
            rejected_qty: x.received - x.accepted,
            ...(rows[x.l.id]?.batch_no?.trim() ? { batch_no: rows[x.l.id].batch_no.trim() } : {}),
            ...(rows[x.l.id]?.expiry_date ? { expiry_date: rows[x.l.id].expiry_date } : {}),
            ...(x.l.price != null ? { unit_cost: x.l.price } : {}),
          })),
      };
      const res = await apiFetch("/procurement/goods-receipts", { method: "POST", body });
      const id = res?.id;
      router.push(id != null ? `/procurement/receipts/${id}` : `/procurement/orders/${orderId}`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href={orderId ? `/procurement/orders/${orderId}` : "/procurement/orders"} className="back-link">
        <span aria-hidden="true">←</span> Back to the order
      </Link>
      <h1 className="page-title">Record goods received</h1>

      {!orderId && (
        <div className="card">
          <p className="card-text">Please start from a purchase order, so we know what was ordered.</p>
          <Link href="/procurement/orders" className="btn btn-primary">
            Choose an order
          </Link>
        </div>
      )}
      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      {loadError && (
        <div className="card">
          <Alert kind="error">{loadError}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {order && (
        <section className="card">
          <p className="card-text">
            <strong>{order.number}</strong>
            {order.supplier ? ` from ${order.supplier}` : ""}. Count what arrived, then type the numbers. We will show you any
            difference before anything is added to stock.
          </p>

          {due.length === 0 ? (
            <p className="card-text">Everything on this order has already been received.</p>
          ) : (
            <form className="form-stack" onSubmit={submit} noValidate>
              <SelectField
                label="Which store is it going into?"
                options={stores.options}
                value={store}
                onChange={(e) => setStore(e.target.value)}
                disabled={saving}
              />

              {due.map((l) => {
                const row = rows[l.id] || { received: "", accepted: "" };
                const diff = lineDifference({
                  ordered: l.ordered - l.received,
                  received: Number(row.received || 0),
                  accepted: Number(row.accepted || 0),
                });
                return (
                  <div key={l.id} className="line-card">
                    <h3 className="line-title">{l.name}</h3>
                    <p className="card-text">
                      Still to arrive: <strong>{l.ordered - l.received}</strong>
                      {l.unit ? ` ${l.unit}` : ""}
                    </p>
                    <TextField
                      label="How many arrived?"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={row.received}
                      onChange={(e) => setRow(l.id, { received: e.target.value })}
                      disabled={saving}
                    />
                    <TextField
                      label="How many are good enough to accept?"
                      hint="Leave out anything damaged, wrong or expired."
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={row.accepted}
                      onChange={(e) => setRow(l.id, { accepted: e.target.value })}
                      disabled={saving}
                    />
                    {l.batchTracking !== "none" && (
                      <TextField
                        label="Batch number"
                        hint="Copy it from the packet or supplier label."
                        required
                        value={row.batch_no || ""}
                        onChange={(e) => setRow(l.id, { batch_no: e.target.value })}
                        disabled={saving}
                      />
                    )}
                    {l.batchTracking === "expiry" && (
                      <TextField
                        label="Expiry date"
                        hint="Copy the date printed on the packet. Expired goods cannot be accepted into stock."
                        type="date"
                        required
                        value={row.expiry_date || ""}
                        onChange={(e) => setRow(l.id, { expiry_date: e.target.value })}
                        disabled={saving}
                      />
                    )}
                    {diff && <p className="diff-flag">⚠ {diff}</p>}
                  </div>
                );
              })}

              <Alert kind="error">{stores.error}</Alert>
              <Alert kind="error">{error}</Alert>
              <div className="decision-buttons">
                <Button type="submit" loading={saving} loadingText="Saving…">
                  Save and check
                </Button>
                <Button variant="secondary" onClick={() => router.back()} disabled={saving}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </section>
      )}
    </main>
  );
}
