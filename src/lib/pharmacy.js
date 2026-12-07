// frontend/src/lib/pharmacy.js
import { relatedName } from "@/lib/org";
import { humanize } from "@/lib/tasks";

// Field names are best guesses until we see real API responses. If a value
// shows up empty on screen, add the real field name to the matching line.

const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const key = (s) => String(s || "").toLowerCase().replace(/[\s-]+/g, "_");

/* ---------- Dispensing records ("issues") ---------- */

export function issueOf(raw = {}) {
  const i = raw?.issue ?? raw ?? {};
  const id = i.id ?? i.issue_id;
  const ward = i.department_name || relatedName(i, "department") || i.ward_name || i.ward;
  const patient = i.patient_name || i.patient;
  const type = key(i.issue_type ?? i.type ?? i.recipient_type) || (patient ? "patient" : ward ? "ward" : "");
  return {
    id,
    number: i.issue_number || i.number || i.reference || (id != null ? `Dispensing ${id}` : "Dispensing"),
    status: key(i.status),
    type,
    patient: typeof patient === "string" ? patient : patient?.name,
    patientNumber: i.patient_number || i.patient_reference || i.patient?.number,
    prescription: i.prescription_reference || i.prescription_ref || i.prescription_number,
    ward: typeof ward === "string" ? ward : "",
    location: i.location_name || relatedName(i, "location"),
    by: i.created_by_name || i.dispensed_by_name || relatedName(i, "created_by"),
    createdAt: i.created_at,
    allowed: Array.isArray(i.allowed_actions) ? i.allowed_actions : undefined,
    lines: (i.lines ?? i.items ?? []).map((l, n) => ({
      id: l.id ?? l.line_id ?? n,
      productId: l.product_id ?? l.product?.id,
      name: l.product_name || relatedName(l, "product") || l.name || "Item",
      unit: l.unit_name || relatedName(l, "unit"),
      planned: num(l.quantity ?? l.requested_quantity ?? l.planned_quantity) ?? 0,
      dispensed: num(l.dispensed_quantity ?? l.actual_quantity),
      batch: l.batch_number,
    })),
  };
}

export function issueStatus(status) {
  const s = key(status);
  if (!s || s === "draft" || s === "pending" || s === "prepared")
    return { stage: "draft", label: "Prepared. Not dispensed yet", tone: "blue", next: "Count out what was actually given, then confirm. Stock only changes when you confirm." };
  if (["dispensed", "completed", "posted"].includes(s))
    return { stage: "dispensed", label: "Dispensed", tone: "plain", next: "Sales go to Finance as a draft for review." };
  if (s === "reversed") return { stage: "reversed", label: "Reversed", tone: "red", next: "This was undone and the stock put back." };
  if (["cancelled", "canceled"].includes(s)) return { stage: "cancelled", label: "Cancelled", tone: "plain", next: "" };
  return { stage: "other", label: humanize(s), tone: "blue", next: "" };
}

export const ISSUE_ACTIONS = {
  reverse: {
    button: "Undo this dispensing",
    variant: "secondary",
    explain: "The items go back into stock and the sale is cancelled. Use this only for a mistake.",
    confirm: "Yes, undo it",
    saving: "Undoing…",
    note: "required",
    noteLabel: "Please tell us why (needed)",
    done: "Done. This has been undone and the stock is back as it was.",
  },
};
export const ISSUE_BY_STAGE = { dispensed: ["reverse"] };

/* ---------- Returns ---------- */

export const DISPOSITIONS = [
  { id: "restock", label: "Put back in stock (still good)" },
  { id: "dispose", label: "Throw away (damaged or expired)" },
];

export function returnOf(raw = {}) {
  const r = raw?.return ?? raw ?? {};
  const id = r.id ?? r.return_id;
  return {
    id,
    number: r.return_number || r.number || r.reference || (id != null ? `Return ${id}` : "Return"),
    status: key(r.status),
    issueNumber: r.issue_number || relatedName(r, "issue"),
    issueId: r.issue_id,
    reason: r.reason || r.notes,
    location: r.location_name || relatedName(r, "location"),
    by: r.created_by_name || relatedName(r, "created_by"),
    createdAt: r.created_at,
    lines: (r.lines ?? r.items ?? []).map((l, n) => ({
      id: l.id ?? l.line_id ?? n,
      name: l.product_name || relatedName(l, "product") || l.name || "Item",
      unit: l.unit_name || relatedName(l, "unit"),
      quantity: num(l.quantity ?? l.requested_quantity) ?? 0,
      returned: num(l.returned_quantity ?? l.confirmed_quantity),
      disposition: key(l.disposition),
    })),
  };
}

export function returnStatus(status) {
  const s = key(status);
  if (!s || ["draft", "pending", "prepared", "submitted"].includes(s))
    return { stage: "draft", label: "Waiting to be checked", tone: "blue", next: "Check what came back and say what happens to each item, then confirm." };
  if (["confirmed", "completed", "posted"].includes(s))
    return { stage: "confirmed", label: "Confirmed", tone: "plain", next: "" };
  if (["cancelled", "canceled", "rejected"].includes(s)) return { stage: "cancelled", label: humanize(s), tone: "red", next: "" };
  return { stage: "other", label: humanize(s), tone: "blue", next: "" };
}