// frontend/src/lib/inventory.js
import { relatedName } from "@/lib/org";
import { humanize } from "@/lib/tasks";

// The API field names are not fixed yet, so the likely ones are tried here.
// If a column looks empty on screen, add the real field name to this list.

export function stockRow(r = {}) {
  const reorder = r.reorder_point == null ? null : Number(r.reorder_point);
  return {
    id: r.product_id ?? r.id,
    name: r.product_name || r.name || relatedName(r, "product") || "Item",
    quantity: r.on_hand ?? r.quantity ?? r.quantity_on_hand ?? r.available,
    unit: r.unit_code || r.unit_name || relatedName(r, "unit") || (typeof r.unit === "string" ? r.unit : ""),
    location: r.location_name || relatedName(r, "location"),
    batch: r.batch_no || r.batch_number || r.batch,
    expiry: r.expiry_date || r.nearest_expiry || r.expires_on,
    code: r.sku || r.code,
    reserved: r.reserved == null ? 0 : Number(r.reserved),
    available: r.available == null ? null : Number(r.available),
    reorderPoint: reorder,
    low: reorder != null && reorder > 0 && r.on_hand != null && Number(r.on_hand) <= reorder,
  };
}

// "Expired", "Expires in 12 days" and whether it needs attention (red).
export function expiryInfo(date) {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const days = Math.ceil((d.getTime() - Date.now()) / 86400000);
  if (days < 0) return { text: "Expired", urgent: true };
  if (days === 0) return { text: "Expires today", urgent: true };
  if (days <= 90) return { text: `Expires in ${days} day${days === 1 ? "" : "s"}`, urgent: true };
  return { text: "", urgent: false };
}

export function qtyText(quantity, unit) {
  if (quantity == null || quantity === "") return "";
  const n = Number(quantity);
  const shown = Number.isNaN(n) ? String(quantity) : n.toLocaleString("en-NG", { maximumFractionDigits: 3 });
  return `${shown}${unit ? ` ${unit}` : ""}`;
}

// A receipt or issue from GET /inventory/receipts/{id} (or /issues/{id}).
export function movementOf(raw = {}) {
  const m = raw?.movement ?? raw ?? {};
  const lines = m.lines ?? [];
  return {
    id: m.id,
    number: m.movement_no,
    type: String(m.movement_type || "").toLowerCase(),
    status: String(m.status || "").toLowerCase(),
    location: lines[0]?.location_name || "",
    reference: m.reason,
    createdAt: m.occurred_at,
    postedAt: m.posted_at,
    lines: lines.map((l) => ({
      name: l.product_name || "Item",
      quantity: l.quantity,
      unit: "",
      batch: l.batch_no,
      cost: l.unit_cost == null ? null : Number(l.unit_cost),
    })),
  };
}

// Plain words for where a receipt or issue is up to.
export function movementStatus(status, kind) {
  if (kind === "other") {
    if (status === "posted" || status === "completed") return { label: "Done. Stock updated", tone: "plain" };
    if (status === "reversed") return { label: "Undone", tone: "red" };
    return { label: humanize(status || "draft"), tone: "plain" };
  }
  const done = kind === "receipt" ? "Added to stock" : "Taken out of stock";
  const waiting = kind === "receipt" ? "Prepared. Not in stock yet" : "Prepared. Not taken out yet";
  if (status === "posted" || status === "completed") return { label: done, tone: "plain" };
  if (status === "reversed") return { label: "Undone", tone: "red" };
  if (!status || status === "draft" || status === "prepared" || status === "pending") {
    return { label: waiting, tone: "blue" };
  }
  return { label: humanize(status), tone: "blue" };
}

// Turns an unknown record into "Label: value" pairs (used where the exact
// shape of the API response is not known yet).
export function facts(row, skip = []) {
  return Object.entries(row || {})
    .filter(([k, v]) => !/(^id$|_id$|created|updated)/.test(k) && !skip.includes(k))
    .filter(([, v]) => ["string", "number"].includes(typeof v) && v !== "")
    .map(([k, v]) => ({ label: humanize(k), value: v }));
}