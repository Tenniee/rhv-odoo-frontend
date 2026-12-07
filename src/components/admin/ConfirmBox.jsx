// frontend/src/components/admin/ConfirmBox.jsx
"use client";

import { useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

// A button that opens a plain "what will happen" check, then asks for a
// final yes. Optional reason or password box. Used for risky admin changes.
//
//   explain   everyday-language sentence(s)
//   details   [[label, value]] shown once more before submitting
//   field     optional { label, type, required } for a reason/password box
//   onConfirm async (fieldValue) => message shown afterwards
export default function ConfirmBox({ button, variant = "secondary", explain, details = [], confirm, saving: savingText = "Saving…", field, onConfirm, onDone, disabled }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    if (saving) return;
    if (field?.required && !value.trim()) return setError("Please fill in the box above first.");
    setSaving(true);
    setError("");
    try {
      const msg = await onConfirm(value.trim());
      setOpen(false);
      setValue("");
      onDone?.(msg);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!open)
    return (
      <div>
        <Button variant={variant} onClick={() => setOpen(true)} disabled={disabled}>
          {button}
        </Button>
      </div>
    );

  return (
    <div className="review-box form-stack">
      <h3 className="card-title">Please check before you continue</h3>
      <p className="card-text">{explain}</p>
      {details.length > 0 && (
        <ul className="review-lines">
          {details.map(([k, v]) => (
            <li key={k}>
              <span className="result-label">{k}</span>
              <span className="result-type">{v}</span>
            </li>
          ))}
        </ul>
      )}
      {field &&
        (field.multiline ? (
          <TextArea label={field.label} value={value} onChange={(e) => setValue(e.target.value)} disabled={saving} />
        ) : (
          <TextField label={field.label} type={field.type || "text"} value={value} onChange={(e) => setValue(e.target.value)} disabled={saving} />
        ))}
      <Alert kind="error">{error}</Alert>
      <div className="decision-buttons">
        <Button onClick={go} loading={saving} loadingText={savingText}>
          {confirm || "Yes, continue"}
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)} disabled={saving}>
          Go back
        </Button>
      </div>
    </div>
  );
}