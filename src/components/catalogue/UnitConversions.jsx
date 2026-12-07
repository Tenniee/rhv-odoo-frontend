// frontend/src/components/catalogue/UnitConversions.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { itemsOf } from "@/lib/org";
import { CONVERSION_FIELDS } from "@/config/catalogue";
import RecordForm from "@/components/organisation/RecordForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// "Other ways this item is counted", for example 1 Box = 24 Tablets.
export default function UnitConversions({ product }) {
  const id = product.id;
  const mainUnit = product.base_unit_code || "main unit";
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setRows(itemsOf(await apiFetch(`/products/${id}/unit-conversions`)));
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(payload) {
    await apiFetch(`/products/${id}/unit-conversions`, { method: "POST", body: { ...payload, to_unit_id: product.base_unit_id } });
    setAdding(false);
    setMessage("Added.");
    await load();
  }

  return (
    <section className="card">
      <h2 className="card-title">Other ways this item is counted</h2>
      <p className="card-text">
        Use this when an item is bought in one unit and used in another, for example a box that holds 24 {mainUnit}.
      </p>

      <Alert kind="error">{error}</Alert>
      <Alert kind="success">{message}</Alert>

      {rows === null && !error && <p className="card-text">Loading…</p>}
      {rows && rows.length === 0 && <p className="card-text">No other units have been added.</p>}
      {rows && rows.length > 0 && (
        <ul className="plain-list">
          {rows.map((c, i) => (
            <li key={c.id ?? i}>
              1 <strong>{c.from_unit || "unit"}</strong> = <strong>{Number(c.factor)}</strong> {c.to_unit || mainUnit}
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <RecordForm
          fields={CONVERSION_FIELDS}
          mode="create"
          submitLabel="Add this unit"
          savingLabel="Adding…"
          onSubmit={add}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <div>
          <Button
            variant="secondary"
            onClick={() => {
              setMessage("");
              setAdding(true);
            }}
          >
            Add another way to count it
          </Button>
        </div>
      )}
    </section>
  );
}