// frontend/src/components/inventory/ProductPicker.jsx
"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { itemsOf, relatedName } from "@/lib/org";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

// "Type the item's name, then tap the right one."
// Searches the catalogue as you type (GET /products?q=).
export default function ProductPicker({ label = "Which item?", value, onChange, stockOnly = false }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const latest = useRef(0);

  useEffect(() => {
    const term = text.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const id = ++latest.current;
    const wait = setTimeout(async () => {
      setSearching(true);
      setError("");
      try {
        const data = await apiFetch(`/products?q=${encodeURIComponent(term)}&limit=${stockOnly ? 40 : 10}`);
        // Only goods that are kept in stock can be received or issued.
        const found = itemsOf(data).filter((p) => !stockOnly || p.is_stockable !== false);
        if (id === latest.current) setResults(found.slice(0, 6));
      } catch (err) {
        if (id === latest.current) setError(err.message);
      } finally {
        if (id === latest.current) setSearching(false);
      }
    }, 300);
    return () => clearTimeout(wait);
  }, [text, stockOnly]);

  if (value) {
    return (
      <div className="picked">
        <p className="current-person">
          Chosen: <strong>{value.name}</strong>
        </p>
        <div>
          <Button variant="secondary" onClick={() => onChange(null)}>
            Choose a different item
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="picker">
      <TextField
        label={label}
        hint={stockOnly ? "Type at least 2 letters. Only items we keep in stock are shown." : "Type at least 2 letters of the item’s name."}
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
      />
      <Alert kind="error">{error}</Alert>
      {searching && <p className="card-text">Searching…</p>}
      {!searching && text.trim().length >= 2 && results.length === 0 && !error && (
        <p className="card-text">{stockOnly ? "No item that we keep in stock matches that. Please check the spelling." : "No item found. Please check the spelling."}</p>
      )}
      {results.length > 0 && (
        <ul className="picker-list">
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="picker-item"
                onClick={() =>
                  onChange({ id: p.id, name: p.name, unit: p.unit_code || relatedName(p, "unit"), unitId: p.base_unit_id })
                }
              >
                <span className="result-label">{p.name}</span>
                <span className="result-type">{[p.sku, p.unit_code || relatedName(p, "unit")].filter(Boolean).join(" · ")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}