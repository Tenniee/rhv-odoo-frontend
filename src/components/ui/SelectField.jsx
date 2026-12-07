// frontend/src/components/ui/SelectField.jsx
"use client";

import { useId } from "react";

// A big drop-down list with a clear label.
export default function SelectField({ label, hint, options = [], placeholder = "Choose one…", ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {hint && <p className="field-hint">{hint}</p>}
      <select id={id} className="input select" {...props}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.id} value={String(o.id)}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}