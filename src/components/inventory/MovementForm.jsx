// frontend/src/components/inventory/MovementForm.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { itemsOf, recordOf } from "@/lib/org";
import { useIdempotencyKey } from "@/lib/idempotency";
import { useOptions } from "@/lib/useOptions";
import LineEditor, { newLine } from "@/components/inventory/LineEditor";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

// Words and endpoints for each kind of movement.
const CONFIG = {
  receipt: {
    title: "Receive goods",
    intro:
      "Write down what has arrived. On the next screen you will check it and press Confirm. Nothing changes in stock until you do.",
    endpoint: "/inventory/receipts",
    detail: (id) => `/inventory/receipts/${id}`,
    locationLabel: "Which store is receiving the goods?",
    otherKey: "supplier_id",
    otherEndpoint: "/suppliers",
    otherLabel: "Who delivered it?",
    otherHint: "Optional.",
    referenceLabel: "Delivery note or invoice number",
    otherShort: "From",
    defaultReason: "Goods received",
    showPrice: true,
    showBatch: true,
    submit: "Save and check",
  },
  issue: {
    title: "Issue stock",
    intro:
      "Write down what is being given out. On the next screen you will check it and press Confirm. Nothing changes in stock until you do.",
    endpoint: "/inventory/issues",
    detail: (id) => `/inventory/issues/${id}`,
    locationLabel: "Which store is giving the items out?",
    otherKey: "department_id",
    otherEndpoint: "/departments",
    otherLabel: "Who is it for?",
    otherHint: "Optional. Choose the department receiving the items.",
    referenceLabel: "Request number or note",
    otherShort: "For",
    defaultReason: "Stock issued",
    showBatch: false,
    submit: "Save and check",
  },
};

const labelOf = (options, value) => options.find((o) => String(o.id) === String(value))?.label || "";

// Finds the batch with this number for the item, or creates it.
async function batchIdFor(line) {
  const number = line.batch_number.trim();
  const found = itemsOf(await apiFetch(`/inventory/batches?product_id=${line.product.id}&limit=100`)).find(
    (b) => String(b.batch_no || "").toLowerCase() === number.toLowerCase()
  );
  if (found) return found.id ?? found.batch_id;
  const made = recordOf(
    await apiFetch("/inventory/batches", {
      method: "POST",
      body: { product_id: line.product.id, batch_no: number, ...(line.expiry_date ? { expiry_date: line.expiry_date } : {}) },
    })
  );
  return made?.id ?? made?.batch_id ?? made?.batch?.id;
}

const idFor = (options, value) => options.find((o) => String(o.id) === String(value))?.id ?? value;

export default function MovementForm({ kind }) {
  const cfg = CONFIG[kind];
  const router = useRouter();

  const locations = useOptions("/locations");
  const others = useOptions(cfg.otherEndpoint);

  const [locationId, setLocationId] = useState("");
  const [otherId, setOtherId] = useState("");
  const [reference, setReference] = useState("");
  const [lines, setLines] = useState(() => [newLine()]);
  const keyFor = useIdempotencyKey();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    if (!locationId) {
      setError(`Please choose: ${cfg.locationLabel}`);
      return;
    }
    const filled = lines.filter((l) => l.product);
    if (filled.length === 0) {
      setError("Please choose at least one item.");
      return;
    }
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) {
      setError(`Please type how many for “${bad.product.name}”. It must be more than zero.`);
      return;
    }

    if (cfg.showBatch) {
      const noNumber = filled.find((l) => l.expiry_date && !l.batch_number.trim());
      if (noNumber) {
        setError(`For “${noNumber.product.name}”, please also type the batch number that goes with the expiry date.`);
        return;
      }
    }

    setSaving(true);
    setError("");
    try {
      const store = idFor(locations.options, locationId);

      // Work out the batch of each line (receipts may need a new batch made).
      const prepared = [];
      for (const l of filled) {
        let batchId = l.batch_id && !["undefined", "null"].includes(String(l.batch_id)) ? l.batch_id : null;
        if (cfg.showBatch && l.batch_number.trim()) batchId = await batchIdFor(l);
        prepared.push({ line: l, batchId });
      }

      // The API wants one line per item and batch, so same ones are added together.
      const merged = new Map();
      for (const { line, batchId } of prepared) {
        const k = `${line.product.id}|${batchId || ""}`;
        const qty = Number(line.quantity);
        const cost = line.unit_price !== "" ? Number(line.unit_price) : undefined;
        if (merged.has(k)) merged.get(k).quantity += qty;
        else
          merged.set(k, {
            product_id: line.product.id,
            location_id: store,
            ...(batchId ? { batch_id: batchId } : {}),
            quantity: qty,
            ...(cfg.showBatch && cost != null && !Number.isNaN(cost) ? { unit_cost: cost } : {}),
          });
      }

      const who = labelOf(others.options, otherId);
      const reason = [reference.trim(), who ? `${cfg.otherShort}: ${who}` : ""].filter(Boolean).join(" · ") || cfg.defaultReason;
      const body = { reason: reason.slice(0, 500), lines: [...merged.values()] };

      const key = keyFor(JSON.stringify(body));
      const res = recordOf(await apiFetch(cfg.endpoint, { method: "POST", body, headers: { "Idempotency-Key": key } }));
      const id = res?.id ?? res?.movement_id ?? res?.movement?.id;
      router.push(id != null ? cfg.detail(id) : "/inventory");
    } catch (err) {
      // Keep everything typed so nothing has to be entered again.
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href="/inventory" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">{cfg.title}</h1>

      <form className="card form-stack" onSubmit={submit} noValidate>
        <p className="card-text">{cfg.intro}</p>

        <SelectField
          label={`${cfg.locationLabel} (needed)`}
          options={locations.options}
          value={locationId}
          onChange={(e) => setLocationId(e.target.value)}
          disabled={saving}
        />
        <SelectField
          label={cfg.otherLabel}
          hint={cfg.otherHint}
          options={others.options}
          value={otherId}
          onChange={(e) => setOtherId(e.target.value)}
          disabled={saving}
        />
        <TextField
          label={cfg.referenceLabel}
          hint="Optional."
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          disabled={saving}
        />

        <h2 className="section-title">Items</h2>
        <LineEditor
          lines={lines}
          setLines={setLines}
          showBatch={cfg.showBatch}
          stockOnly
          showPrice={cfg.showPrice}
          batchChoice={!cfg.showBatch}
          locationId={locationId}
          disabled={saving}
        />

        <Alert kind="error">{locations.error || others.error}</Alert>
        <Alert kind="error">{error}</Alert>

        <div className="decision-buttons">
          <Button type="submit" loading={saving} loadingText="Saving…">
            {cfg.submit}
          </Button>
          <Button variant="secondary" onClick={() => router.push("/inventory")} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </main>
  );
}