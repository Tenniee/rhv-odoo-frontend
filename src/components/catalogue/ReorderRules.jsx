// frontend/src/components/catalogue/ReorderRules.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { itemsOf } from "@/lib/org";
import { POLICY_FIELDS } from "@/config/catalogue";
import RecordForm from "@/components/organisation/RecordForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

function ruleText(row, unit) {
  if (row.reorder_point == null) return "No reorder rule set yet.";
  const u = unit ? ` ${unit}` : "";
  return `Order more when stock falls to ${Number(row.reorder_point)}${u}.${
    row.reorder_quantity != null ? ` Usual amount to order: ${Number(row.reorder_quantity)}${u}.` : ""
  }`;
}

// "Where it is kept and when to order more", one rule per location.
export default function ReorderRules({ product }) {
  const id = product.id;
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(null); // a location id, or "new"

  const load = useCallback(async () => {
    setError("");
    try {
      setRows(itemsOf(await apiFetch(`/products/${id}/locations`)));
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(locationId, body) {
    await apiFetch(`/products/${id}/locations/${locationId}/policy`, { method: "PUT", body });
    setEditing(null);
    setMessage("The reorder rule has been saved.");
    await load();
  }

  return (
    <section className="card">
      <h2 className="card-title">Where it is kept, and when to order more</h2>
      <p className="card-text">Each place that keeps this item can have its own rule.</p>

      <Alert kind="error">{error}</Alert>
      <Alert kind="success">{message}</Alert>

      {rows === null && !error && <p className="card-text">Loading…</p>}
      {rows && rows.length === 0 && <p className="card-text">No locations have been set up for this item yet.</p>}

      {rows && rows.length > 0 && (
        <div className="result-list">
          {rows.map((row, i) => {
            const locId = row.location_id;
            const name = row.name || "Location";
            return (
              <div key={locId ?? i} className="simple-row">
                {editing === locId ? (
                  <div className="simple-row-form">
                    <p className="review-line">{name}</p>
                    <RecordForm
                      fields={POLICY_FIELDS}
                      initial={row}
                      mode="edit"
                      submitLabel="Save rule"
                      savingLabel="Saving…"
                      onSubmit={(body) => save(locId, body)}
                      onCancel={() => setEditing(null)}
                    />
                  </div>
                ) : (
                  <>
                    <span className="result-text">
                      <span className="result-label">{name}</span>
                      <span className="result-type">{ruleText(row, product.base_unit_code)}</span>
                    </span>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setMessage("");
                        setEditing(locId);
                      }}
                    >
                      Change
                    </Button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editing === "new" ? (
        <RecordForm
          fields={[
            { key: "location_id", label: "Location", type: "select", optionsFrom: "/locations?limit=100", required: true },
            ...POLICY_FIELDS,
          ]}
          mode="create"
          submitLabel="Save rule"
          savingLabel="Saving…"
          onSubmit={({ location_id, ...body }) => save(location_id, body)}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <div>
          <Button
            variant="secondary"
            onClick={() => {
              setMessage("");
              setEditing("new");
            }}
          >
            Add another location
          </Button>
        </div>
      )}
    </section>
  );
}