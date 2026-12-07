// frontend/src/components/requests/StockRequestForm.jsx
"use client";

import { useState } from "react";
import LineEditor, { newLine } from "@/components/inventory/LineEditor";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// Start a new supply request, or change a draft.
// `initial` (optional) comes from stockRequestOf().
// onSubmit receives { lines: [...] }. The department comes from the person's staff record.
export default function StockRequestForm({ initial, submitLabel, savingLabel, onSubmit, onCancel }) {
  // Lines that were typed in by hand (not from the catalogue) are kept as they are.
  const fixed = (initial?.lines || []).filter((l) => !l.productId && l.freeText);
  const [lines, setLines] = useState(() => {
    const fromCatalogue = (initial?.lines || []).filter((l) => l.productId);
    return fromCatalogue.length
      ? fromCatalogue.map((l) => ({
          ...newLine(),
          product: { id: l.productId, name: l.name, unit: l.unit, unitId: l.unitId },
          quantity: String(l.requested),
        }))
      : [newLine()];
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    const filled = lines.filter((l) => l.product);
    if (filled.length + fixed.length === 0) {
      setError("Please choose at least one item.");
      return;
    }
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) {
      setError(`Please type how many “${bad.product.name}” you need. It must be more than zero.`);
      return;
    }
    const noUnit = filled.find((l) => !l.product.unitId);
    if (noUnit) {
      setError(`“${noUnit.product.name}”: please choose this item again so its unit is picked up.`);
      return;
    }
    const same = new Set();
    for (const l of filled) {
      if (same.has(l.product.id)) {
        setError(`“${l.product.name}” is on the list twice. Please keep it once and add the amounts together.`);
        return;
      }
      same.add(l.product.id);
    }

    const body = [
      ...filled.map((l) => ({ product_id: l.product.id, unit_id: l.product.unitId, requested_qty: Number(l.quantity) })),
      ...fixed.map((l) => ({ free_text_description: l.freeText, unit_id: l.unitId, requested_qty: l.requested })),
    ];

    setSaving(true);
    setError("");
    try {
      await onSubmit({ lines: body });
    } catch (err) {
      // Keep everything typed so nothing has to be entered again.
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <h2 className="section-title">Items</h2>
      {fixed.length > 0 && (
        <ul className="review-lines">
          {fixed.map((l) => (
            <li key={l.id}>
              <span className="result-label">{l.freeText}</span>
              <span className="stock-qty">{l.requested}</span>
            </li>
          ))}
        </ul>
      )}
      <LineEditor lines={lines} setLines={setLines} showBatch={false} stockOnly disabled={saving} />

      <Alert kind="error">{error}</Alert>

      <div className="decision-buttons">
        <Button type="submit" loading={saving} loadingText={savingLabel}>
          {submitLabel}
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