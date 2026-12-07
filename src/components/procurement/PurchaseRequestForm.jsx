// frontend/src/components/procurement/PurchaseRequestForm.jsx
"use client";

import { useState } from "react";
import { useOptions } from "@/lib/useOptions";
import LineEditor, { newLine } from "@/components/inventory/LineEditor";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";

// A new purchase request, or a change to a draft.
// `initial` (optional) comes from purchaseRequestOf().
// onSubmit receives { department_id, lines } exactly as the API wants them.
export default function PurchaseRequestForm({ initial, submitLabel, savingLabel, onSubmit, onCancel }) {
  const departments = useOptions("/departments?limit=100");
  const [departmentId, setDepartmentId] = useState(initial?.departmentId ? String(initial.departmentId) : "");
  const [lines, setLines] = useState(() =>
    initial?.lines?.length
      ? initial.lines.map((l) => ({
          ...newLine(),
          product: { id: l.productId, name: l.name, unit: l.unit, unitId: l.unitId },
          quantity: String(l.requested),
          unit_price: l.price != null ? String(l.price) : "",
        }))
      : [newLine()]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    if (!departmentId) return setError("Please choose the department this is for.");
    const filled = lines.filter((l) => l.product);
    if (filled.length === 0) return setError("Please choose at least one item.");
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) return setError(`Please type how many “${bad.product.name}” are needed. It must be more than zero.`);
    const noUnit = filled.find((l) => !l.product.unitId);
    if (noUnit) return setError(`“${noUnit.product.name}”: please choose this item again so its unit is picked up.`);

    setSaving(true);
    setError("");
    try {
      await onSubmit({
        department_id: departmentId,
        lines: filled.map((l) => ({
          product_id: l.product.id,
          unit_id: l.product.unitId,
          quantity: Number(l.quantity),
          ...(Number(l.unit_price) > 0 ? { estimated_unit_price: Number(l.unit_price) } : {}),
        })),
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <SelectField
        label="Which department is this for? (needed)"
        options={departments.options}
        value={departmentId}
        onChange={(e) => setDepartmentId(e.target.value)}
        disabled={saving}
      />
      <h2 className="section-title">What do we need to buy?</h2>
      <LineEditor lines={lines} setLines={setLines} showBatch={false} showPrice disabled={saving} />
      <Alert kind="error">{departments.error}</Alert>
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