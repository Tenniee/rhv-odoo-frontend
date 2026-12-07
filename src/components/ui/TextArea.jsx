// frontend/src/components/ui/TextArea.jsx
"use client";

import { useId } from "react";

// A big, clearly labelled box for typing a few sentences.
export default function TextArea({ label, hint, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {hint && <p className="field-hint">{hint}</p>}
      <textarea id={id} className="input textarea" rows={4} {...props} />
    </div>
  );
}