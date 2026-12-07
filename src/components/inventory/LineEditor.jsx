// frontend/src/components/inventory/LineEditor.jsx
"use client";

import BatchSelect from "@/components/inventory/BatchSelect";
import ProductPicker from "@/components/inventory/ProductPicker";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

export const newLine = () => ({
  key: Math.random().toString(36).slice(2),
  product: null,
  quantity: "",
  batch_number: "",
  expiry_date: "",
  unit_price: "",
  batch_id: "",
});

// The list of items on a receipt or issue. Each line: item, how many, and
// (for receipts) batch number and expiry date.
export default function LineEditor({ lines, setLines, showBatch, showPrice = false, batchChoice = false, stockOnly = false, locationId = "", disabled }) {
  const update = (key, patch) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const remove = (key) => setLines((ls) => ls.filter((l) => l.key !== key));

  return (
    <div className="lines">
      {lines.map((line, i) => (
        <div key={line.key} className="line-card">
          <div className="line-head">
            <h3 className="line-title">Item {i + 1}</h3>
            {lines.length > 1 && (
              <Button variant="secondary" onClick={() => remove(line.key)} disabled={disabled}>
                Remove
              </Button>
            )}
          </div>

          <ProductPicker
            stockOnly={stockOnly}
            value={line.product}
            onChange={(product) => update(line.key, { product, batch_id: "", batch_number: "", expiry_date: "" })}
          />

          {line.product && (
            <>
              <TextField
                label={`How many?${line.product.unit ? ` (${line.product.unit})` : ""}`}
                type="number"
                inputMode="decimal"
                min="0"
                value={line.quantity}
                onChange={(e) => update(line.key, { quantity: e.target.value })}
                disabled={disabled}
              />
              {showPrice && (
                <TextField
                  label="Price for one (₦)"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={line.unit_price}
                  onChange={(e) => update(line.key, { unit_price: e.target.value })}
                  disabled={disabled}
                />
              )}
              {batchChoice && (
                <BatchSelect
                  productId={line.product.id}
                  locationId={locationId}
                  unit={line.product.unit}
                  value={line.batch_id}
                  onChange={(batch_id) => update(line.key, { batch_id })}
                  disabled={disabled}
                />
              )}
              {showBatch && (
                <>
                  <TextField
                    label="Batch number"
                    hint="Optional. Printed on the packet."
                    value={line.batch_number}
                    onChange={(e) => update(line.key, { batch_number: e.target.value })}
                    disabled={disabled}
                  />
                  <TextField
                    label="Expiry date"
                    hint="Optional. The date printed on the packet."
                    type="date"
                    value={line.expiry_date}
                    onChange={(e) => update(line.key, { expiry_date: e.target.value })}
                    disabled={disabled}
                  />
                </>
              )}
            </>
          )}
        </div>
      ))}

      <div>
        <Button variant="secondary" onClick={() => setLines((ls) => [...ls, newLine()])} disabled={disabled}>
          + Add another item
        </Button>
      </div>
    </div>
  );
}