// frontend/src/components/inventory/BatchSelect.jsx
"use client";

import { useGet } from "@/lib/useGet";
import { itemsOf } from "@/lib/org";
import { qtyText } from "@/lib/inventory";
import { shortDate } from "@/lib/tasks";
import SelectField from "@/components/ui/SelectField";

// "Which batch is it from?" for stock going out. Shows only batches that
// still have some left in the chosen store. Leaving it empty is allowed for
// items that are not tracked by batch.
export default function BatchSelect({ productId, locationId, value, onChange, unit, disabled }) {
  const { data, loading, error } = useGet(`/inventory/batches?product_id=${productId}&limit=100`);

  const rows = itemsOf(data).filter((b) => {
    if (b.location_id && locationId && String(b.location_id) !== String(locationId)) return false;
    // A batch with no stock balance in any store has nothing to take out.
    if (b.on_hand == null || Number(b.on_hand) <= 0) return false;
    return true;
  });

  // Nothing to choose from: do not show an empty box.
  if (loading || error || rows.length === 0) return null;

  const options = rows
    .filter((b) => (b.id ?? b.batch_id) != null)
    .map((b) => ({
    id: b.id ?? b.batch_id,
    label: [
      b.batch_no ? `Batch ${b.batch_no}` : "No batch number",
      b.expiry_date ? `expires ${shortDate(b.expiry_date)}` : "",
      b.on_hand != null ? `${qtyText(b.on_hand, unit)} left` : "",
    ]
      .filter(Boolean)
      .join(" · "),
  }));
  if (options.length === 0) return null;

  return (
    <SelectField
      label="Which batch?"
      hint="Optional. Choose the batch you are taking from."
      placeholder="Any batch"
      options={options}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
    />
  );
}