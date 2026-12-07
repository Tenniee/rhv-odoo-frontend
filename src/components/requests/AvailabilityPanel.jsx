// frontend/src/components/requests/AvailabilityPanel.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { itemsOf, relatedName } from "@/lib/org";
import { facts } from "@/lib/inventory";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

function line(r = {}) {
  const requested = Number(r.requested_qty ?? r.requested ?? r.quantity);
  const available = Number(r.available ?? r.available_qty ?? r.on_hand);
  return {
    unit: r.unit_code || "",
    name: r.product_name || r.free_text_description || relatedName(r, "product") || r.name || "Item",
    requested,
    available,
    known: !Number.isNaN(requested) && !Number.isNaN(available),
  };
}

// "Is there enough in the Store?" Only asked for when the person presses the button.
export default function AvailabilityPanel({ id }) {
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function check() {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch(`/stock-requests/${id}/availability`);
      setRows(itemsOf(data?.lines ? data.lines : data));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <h2 className="card-title">Is there enough in the Store?</h2>

      {rows === null ? (
        <>
          <p className="card-text">Check what the Store has right now for the items on this request.</p>
          <Alert kind="error">{error}</Alert>
          <div>
            <Button variant="secondary" onClick={check} loading={loading} loadingText="Checking…">
              Check what is in stock
            </Button>
          </div>
        </>
      ) : rows.length === 0 ? (
        <p className="card-text">No stock information was returned.</p>
      ) : (
        <ul className="review-lines">
          {rows.map((r, i) => {
            const l = line(r);
            const enough = l.known && l.available >= l.requested;
            return (
              <li key={i}>
                <span className="result-label">{l.name}</span>
                <span className={`status ${l.known ? (enough ? "status-blue" : "status-red") : "status-plain"}`}>
                  {l.known ? (enough ? "Enough in stock" : `Only ${l.available}${l.unit ? ` ${l.unit}` : ""} available`) : "See below"}
                </span>
                {l.known ? (
                  <span className="result-type">
                    You asked for {l.requested}{l.unit ? ` ${l.unit}` : ""}. The Store has {l.available}.
                  </span>
                ) : (
                  <span className="result-type">
                    {facts(r, ["product_name", "name"])
                      .map((f) => `${f.label}: ${f.value}`)
                      .join(" · ")}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}