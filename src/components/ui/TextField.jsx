// frontend/src/components/ui/TextField.jsx
"use client";

import { useId, useState } from "react";

// A big, clearly labelled text box. For passwords, a plain-word
// "Show" / "Hide" button lets people check what they typed.
export default function TextField({ label, hint, type = "text", ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {hint && <p className="field-hint">{hint}</p>}
      <div className="field-control">
        <input
          id={id}
          className={`input ${isPassword ? "has-toggle" : ""}`}
          type={isPassword && visible ? "text" : type}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className="toggle-btn"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
      </div>
    </div>
  );
}