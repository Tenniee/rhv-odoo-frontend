// frontend/src/components/finance/BillForm.jsx
"use client";

import { useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { money } from "@/lib/format";
import { itemsOf } from "@/lib/org";
import { orderOf } from "@/lib/procurement";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

const blank = (n) => ({ key: n, description: "", quantity: "", unit_price: "", tax: "", poLineId: null, productId: null });

// A supplier bill. Choose the supplier, optionally the purchase order it is for
// (the items that arrived are filled in for you), then check the lines and the total.
// onSubmit receives the body exactly as the API wants it.
export default function BillForm({ onSubmit, onCancel }) {
  const suppliers = useOptions("/suppliers");
  const next = useRef(1);
  const [supplierId, setSupplierId] = useState("");
  const [orderId, setOrderId] = useState("");
  const [invoice, setInvoice] = useState("");
  const [billDate, setBillDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [lines, setLines] = useState([blank(0)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const orders = useGet(supplierId ? "/procurement/purchase-orders?limit=100" : null);
  const orderChoices = itemsOf(orders.data || [])
    .filter((o) => String(o.supplier_id) === String(supplierId) && ["issued", "partially_received", "received"].includes(o.status))
    .map((o) => ({ id: o.id, label: o.po_no }));

  async function pickOrder(id) {
    setOrderId(id);
    if (!id) return;
    setError("");
    try {
      const o = orderOf(await apiFetch(`/procurement/purchase-orders/${id}`));
      const arrived = o.lines.filter((l) => l.received > 0);
      if (arrived.length === 0) return setError("Nothing has been received on that order yet, so there is nothing to bill.");
      setLines(
        arrived.map((l) => ({
          key: next.current++,
          description: l.name,
          quantity: String(l.received),
          unit_price: l.price != null ? String(l.price) : "",
          tax: "",
          poLineId: l.id,
          productId: l.productId,
        }))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  const setLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const lineTotal = (l) => (Number(l.quantity) || 0) * (Number(l.unit_price) || 0) + (Number(l.tax) || 0);
  const total = lines.reduce((t, l) => t + lineTotal(l), 0);

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    if (!supplierId) return setError("Please choose the supplier.");
    if (!invoice.trim()) return setError("Please type the invoice number.");
    if (!billDate) return setError("Please choose the invoice date.");
    const filled = lines.filter((l) => l.description.trim() || l.quantity || l.unit_price);
    if (filled.length === 0) return setError("Please add at least one item.");
    const bad = filled.find((l) => !l.description.trim() || !(Number(l.quantity) > 0) || !(Number(l.unit_price) >= 0) || l.unit_price === "");
    if (bad) return setError("Every item needs a description, a quantity above zero and a price.");
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        supplier_id: supplierId,
        bill_no: invoice.trim(),
        supplier_reference: invoice.trim(),
        bill_date: billDate,
        ...(dueDate ? { due_date: dueDate } : {}),
        lines: filled.map((l) => ({
          description: l.description.trim(),
          quantity: Number(l.quantity),
          unit_price: Number(l.unit_price),
          tax_amount: Number(l.tax) || 0,
          ...(l.poLineId ? { purchase_order_line_id: l.poLineId } : {}),
          ...(l.productId ? { product_id: l.productId } : {}),
        })),
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <SelectField label="Which supplier? (needed)" options={suppliers.options} value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setOrderId(""); }} disabled={saving} />
      {supplierId && (
        <SelectField
          label="Which purchase order is it for?"
          hint="Optional, but needed to check the bill against what was delivered. The items that arrived are filled in below."
          placeholder="Not for an order"
          options={orderChoices}
          value={orderId}
          onChange={(e) => pickOrder(e.target.value)}
          disabled={saving}
        />
      )}
      <TextField label="Invoice number (needed)" hint="The number printed on the supplier's invoice." value={invoice} onChange={(e) => setInvoice(e.target.value)} disabled={saving} />
      <TextField label="Invoice date (needed)" type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} disabled={saving} />
      <TextField label="Pay by" hint="Optional." type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} disabled={saving} />

      <h2 className="section-title">What is on the invoice?</h2>
      <div className="lines">
        {lines.map((l, i) => (
          <div key={l.key} className="line-card">
            <div className="line-head">
              <span className="line-title">Item {i + 1}</span>
              {lines.length > 1 && (
                <Button variant="secondary" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} disabled={saving}>
                  Remove
                </Button>
              )}
            </div>
            <TextField label="What is it?" value={l.description} onChange={(e) => setLine(l.key, { description: e.target.value })} disabled={saving} />
            <TextField label="How many?" type="number" inputMode="decimal" min="0" value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value })} disabled={saving} />
            <TextField label="Price of one (₦)" type="number" inputMode="decimal" min="0" value={l.unit_price} onChange={(e) => setLine(l.key, { unit_price: e.target.value })} disabled={saving} />
            <TextField label="Tax on this item (₦)" hint="Optional." type="number" inputMode="decimal" min="0" value={l.tax} onChange={(e) => setLine(l.key, { tax: e.target.value })} disabled={saving} />
            <p className="card-text">
              This item: <strong>{money(lineTotal(l))}</strong>
            </p>
          </div>
        ))}
        <div>
          <Button variant="secondary" onClick={() => setLines((ls) => [...ls, blank(next.current++)])} disabled={saving}>
            + Add another item
          </Button>
        </div>
      </div>

      <p className="card-text">
        Total on the invoice: <strong>{money(total)}</strong>
      </p>
      <Alert kind="error">{suppliers.error || orders.error}</Alert>
      <Alert kind="error">{error}</Alert>
      <div className="decision-buttons">
        <Button type="submit" loading={saving} loadingText="Saving…">
          Save draft bill
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}