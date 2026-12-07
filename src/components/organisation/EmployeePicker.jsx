// frontend/src/components/organisation/EmployeePicker.jsx
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { departmentName, fullName, itemsOf } from "@/lib/org";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

// "Type a name, then tap the right person." The search runs on the server
// as you type, so it works however many staff there are.
export default function EmployeePicker({ label, value, onChange, excludeId }) {
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [searched, setSearched] = useState("");

  useEffect(() => {
    const t = text.trim();
    if (!t) {
      setMatches([]);
      setSearched("");
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const d = await apiFetch(`/employees?q=${encodeURIComponent(t)}&limit=8`);
        setMatches(itemsOf(d).filter((e) => e.id !== excludeId && e.is_active !== false));
        setSearched(t);
        setError("");
      } catch (err) {
        setError(err.message);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [text, excludeId]);

  if (value) {
    return (
      <div className="picked">
        <p className="current-person">
          Chosen: <strong>{fullName(value)}</strong>
        </p>
        <Button variant="secondary" onClick={() => onChange(null)}>
          Choose someone else
        </Button>
      </div>
    );
  }

  return (
    <div className="picker">
      <TextField label={label} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
      <Alert kind="error">{error}</Alert>
      {searched && searched === text.trim() && matches.length === 0 && !error && <p className="card-text">Nobody found. Please check the spelling.</p>}
      {matches.length > 0 && (
        <ul className="picker-list">
          {matches.map((e) => (
            <li key={e.id}>
              <button type="button" className="picker-item" onClick={() => onChange(e)}>
                <span className="result-label">{fullName(e)}</span>
                <span className="result-type">{[e.employee_no ? `No. ${e.employee_no}` : "", departmentName(e)].filter(Boolean).join(" · ")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}