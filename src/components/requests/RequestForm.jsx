// frontend/src/components/requests/RequestForm.jsx
"use client";

import { useState } from "react";
import { useOptions } from "@/lib/useOptions";
import LineEditor, { newLine } from "@/components/inventory/LineEditor";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

const idFor = (options, value) => options.find((o) => String(o.id) === String(value))?.id ?? value;

// Used to start a new request and to change a draft.
// `initial` (optional) is a request from requestOf().
// onSubmit receives { header, lines }.
export default function RequestForm({ initial, submitLabel, savingLabel, onSubmit, onCancel, showStore = true, showPrice = false }) {
  const departments = useOptions("/departments");
  const locations = useOptions("/locations");

  const [departmentId, setDepartmentId] = useState(initial?.departmentId != null ? String(initial.departmentId) : "");
  const [locationId, setLocationId] = useState(initial?.locationId != null ? String(initial.locationId) : "");
  const [reason, setReason] = useState(initial?.reason || "");
  const [neededBy, setNeededBy] = useState(initial?.neededBy ? String(initial.neededBy).slice(0, 10) : "");
  const [lines, setLines] = useState(() =>
    initial?.lines?.length
      ? initial.lines.map((l) => ({
          ...newLine(),
          product: { id: l.productId, name: l.name, unit: l.unit },
          quantity: String(l.requested),
        }))
      : [newLine()]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    const filled = lines.filter((l) => l.product);
    if (filled.length === 0) {
      setError("Please choose at least one item.");
      return;
    }
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) {
      setError(`Please type how many “${bad.product.name}” you need. It must be more than zero.`);
      return;
    }

    const header = {};
    if (departmentId) header.department_id = idFor(departments.options, departmentId);
    if (showStore && locationId) header.location_id = idFor(locations.options, locationId);
    if (reason.trim()) header.reason = reason.trim();
    if (neededBy) header.needed_by = neededBy;

    setSaving(true);
    setError("");
    try {
      await onSubmit({
        header,
        lines: filled.map((l) => {
          const line = { product_id: l.product.id, quantity: Number(l.quantity) };
          if (showPrice && Number(l.unit_price) > 0) line.unit_price = Number(l.unit_price);
          return line;
        }),
      });
    } catch (err) {
      // Keep everything typed so nothing has to be entered again.
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <SelectField
        label="Which department is asking?"
        hint="Optional."
        options={departments.options}
        value={departmentId}
        onChange={(e) => setDepartmentId(e.target.value)}
        disabled={saving}
      />
      {showStore && (
        <SelectField
          label="Which store should supply it?"
          hint="Optional. Leave empty if you are not sure."
          options={locations.options}
          value={locationId}
          onChange={(e) => setLocationId(e.target.value)}
          disabled={saving}
        />
      )}
      <TextArea
        label="What is it for?"
        hint="Optional. A short reason helps the manager approve it faster."
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        disabled={saving}
      />
      <TextField
        label="Needed by"
        hint="Optional."
        type="date"
        value={neededBy}
        onChange={(e) => setNeededBy(e.target.value)}
        disabled={saving}
      />

      <h2 className="section-title">What do you need?</h2>
      <LineEditor lines={lines} setLines={setLines} showBatch={false} showPrice={showPrice} disabled={saving} />

      <Alert kind="error">{departments.error || locations.error}</Alert>
      <Alert kind="error">{error}</Alert>

      <div className="decision-buttons">
        <Button type="submit" loading={saving} loadingText={savingLabel || "Saving…"}>
          {submitLabel || "Save"}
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