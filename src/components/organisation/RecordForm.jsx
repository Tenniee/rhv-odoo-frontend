// frontend/src/components/organisation/RecordForm.jsx
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { itemsOf, labelOf, toPayload } from "@/lib/org";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

// One form for departments, locations and employees. The boxes come from
// the `fields` list in config/organisation.js.
export default function RecordForm({ fields, initial = {}, mode, submitLabel, savingLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.key, initial[f.key] == null ? "" : String(initial[f.key])]))
  );
  // Fixed choices (`options` on a field) are ready at once; others load from `optionsFrom`.
  const [options, setOptions] = useState(() => Object.fromEntries(fields.filter((f) => f.options).map((f) => [f.key, f.options])));
  const [optionsError, setOptionsError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load the choices for any drop-down lists.
  useEffect(() => {
    fields
      .filter((f) => f.type === "select" && f.optionsFrom)
      .forEach(async (f) => {
        try {
          const data = await apiFetch(f.optionsFrom);
          const list = itemsOf(data).map((r) => ({ id: r.id, label: labelOf(r) }));
          setOptions((o) => ({ ...o, [f.key]: list }));
        } catch (err) {
          setOptionsError(err.message);
        }
      });
  }, [fields]);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    const missing = fields.filter((f) => f.required && !String(values[f.key] || "").trim());
    if (missing.length) {
      setError(`Please fill in: ${missing.map((f) => f.label).join(", ")}.`);
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSubmit(toPayload(values, fields, mode, options));
    } catch (err) {
      // Keep everything typed so nothing has to be retyped.
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      {fields.map((f) => {
        const label = f.required ? `${f.label} (needed)` : f.label;
        if (f.type === "textarea") {
          return (
            <TextArea key={f.key} label={label} hint={f.hint} value={values[f.key]} onChange={set(f.key)} disabled={saving} />
          );
        }
        if (f.type === "select") {
          return (
            <SelectField
              key={f.key}
              label={label}
              hint={f.hint}
              options={options[f.key] || []}
              value={values[f.key]}
              onChange={set(f.key)}
              disabled={saving}
            />
          );
        }
        return (
          <TextField
            key={f.key}
            label={label}
            hint={f.hint}
            type={f.type || "text"}
            value={values[f.key]}
            onChange={set(f.key)}
            disabled={saving}
          />
        );
      })}

      <Alert kind="error">{optionsError}</Alert>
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