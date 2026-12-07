// frontend/src/components/catalogue/SupplierPrices.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { itemsOf } from "@/lib/org";
import { money } from "@/lib/format";
import { PRICE_FIELDS } from "@/config/catalogue";
import { useOptions } from "@/lib/useOptions";
import RecordForm from "@/components/organisation/RecordForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// Prices suppliers have quoted for this item (PUT /products/{id}/suppliers/{supplier}).
// The list comes from GET /products/{id}/suppliers when the backend has it.
// Until then, prices saved on this screen are listed so people can see what they did.
export default function SupplierPrices({ product }) {
  const names = useOptions("/suppliers?limit=100");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [rows, setRows] = useState(null); // null = no list endpoint
  const [local, setLocal] = useState({});

  const load = useCallback(async () => {
    try {
      setRows(itemsOf(await apiFetch(`/products/${product.id}/suppliers`)));
    } catch {
      setRows(null);
    }
  }, [product.id]);

  useEffect(() => {
    load();
  }, [load]);

  const nameOf = (sid) => names.options.find((o) => String(o.id) === String(sid))?.label || "Supplier";

  async function save({ supplier_id, quoted_unit_price, supplier_product_ref }) {
    const saved = await apiFetch(`/products/${product.id}/suppliers/${supplier_id}`, {
      method: "PUT",
      body: { quoted_unit_price, ...(supplier_product_ref ? { supplier_product_ref } : { supplier_product_ref: null }) },
    });
    setLocal((l) => ({ ...l, [supplier_id]: saved ?? { supplier_id, quoted_unit_price } }));
    setAdding(false);
    setMessage(`The quoted price of ${money(quoted_unit_price)} has been saved.`);
    await load();
  }

  const shown = rows ?? Object.values(local);

  return (
    <section className="card">
      <h2 className="card-title">Supplier prices</h2>
      <p className="card-text">The price each supplier has quoted for one {product.base_unit_code || "main unit"} of this item.</p>

      <Alert kind="success">{message}</Alert>

      {shown.length > 0 && (
        <ul className="plain-list">
          {shown.map((s) => (
            <li key={s.supplier_id}>
              <strong>{s.supplier_name || s.name || nameOf(s.supplier_id)}</strong>: {s.quoted_unit_price == null ? "No price" : money(Number(s.quoted_unit_price))}
              {s.supplier_product_ref ? ` · their code ${s.supplier_product_ref}` : ""}
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <RecordForm
          fields={PRICE_FIELDS}
          mode="create"
          submitLabel="Save price"
          savingLabel="Saving…"
          onSubmit={save}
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
            Record a supplier’s price
          </Button>
        </div>
      )}
    </section>
  );
}