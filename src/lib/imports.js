// frontend/src/lib/imports.js
import { itemsOf } from "@/lib/org";
import { humanize, shortDate } from "@/lib/tasks";

// Field names are best guesses until we see real API responses. If a value
// shows up empty on screen, add the real field name to the matching line.

const key = (s) => String(s || "").toLowerCase().replace(/[\s-]+/g, "_");
const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

export const AREAS = {
  hr: { title: "Staff and leave", match: ["hr", "employee", "leave"] },
  store: { title: "Store and stock", match: ["store", "inventory", "stock", "product", "supplier", "opening"] },
  finance: { title: "Finance", match: ["finance", "revenue", "expense", "budget", "bill", "payment"] },
  pharmacy: { title: "Pharmacy", match: ["pharmacy", "dispens"] },
};

export const templateOf = (t = {}) => ({
  type: t.operation_type || t.type || t.key || t.id,
  label: t.label || t.name || t.title || humanize(t.operation_type || t.type || ""),
  text: t.description || t.help || "",
  area: key(t.module || t.area || t.category),
});

// Keep the templates for one area. If none match, show them all rather than nothing.
export function templatesFor(list, area) {
  const all = itemsOf(list).map(templateOf).filter((t) => t.type);
  const words = AREAS[area]?.match;
  if (!words) return all;
  const mine = all.filter((t) => words.some((w) => `${t.area} ${key(t.type)}`.includes(w)));
  return mine.length ? mine : all;
}

export function batchOf(raw = {}) {
  const b = raw?.batch ?? raw ?? {};
  const id = b.id ?? b.batch_id;
  const type = b.operation_type || b.type;
  return {
    id,
    type,
    typeLabel: b.operation_label || humanize(type || "Upload"),
    file: b.file_name || b.filename || b.original_filename,
    status: key(b.status),
    totalRows: num(b.total_rows ?? b.row_count ?? b.rows),
    goodRows: num(b.valid_rows ?? b.success_rows ?? b.ok_rows),
    badRows: num(b.error_rows ?? b.invalid_rows ?? b.error_count),
    by: b.created_by_name || b.uploaded_by_name,
    createdAt: b.created_at,
    message: b.message,
    nextAction: raw?.next_action || b.next_action,
    waitingApproval: b.requires_approval === true || key(b.status).includes("approval"),
    created: itemsOf(b.created_records ?? b.records ?? b.effects ?? []),
    canReverse: b.can_reverse ?? b.reversible,
  };
}

export function importStatus(status, waiting) {
  const s = key(status);
  if (waiting || s.includes("approval")) return { stage: "approval", label: "Waiting for approval", tone: "blue", next: "A manager has to approve this file before it is applied." };
  if (["uploaded", "validated", "previewed", "pending", "draft", "ready"].includes(s) || !s)
    return { stage: "checked", label: "Checked. Waiting for you", tone: "blue", next: "Look at what will happen, then confirm." };
  if (["confirmed", "approved"].includes(s)) return { stage: "confirmed", label: s === "approved" ? "Approved. Ready to apply" : "Confirmed. Not applied yet", tone: "blue", next: "Apply the checked rows together." };
  if (["processing", "running"].includes(s)) return { stage: "processing", label: "Being applied…", tone: "blue", next: "Please wait a moment, then check again." };
  if (["processed", "completed", "applied", "done"].includes(s)) return { stage: "done", label: "Applied", tone: "plain", next: "" };
  if (["reversed", "rolled_back"].includes(s)) return { stage: "reversed", label: "Reversed", tone: "red", next: "This upload was undone." };
  if (["failed", "error", "rejected"].includes(s)) return { stage: "failed", label: humanize(s), tone: "red", next: "Nothing was applied. See the problems below." };
  if (["cancelled", "canceled"].includes(s)) return { stage: "cancelled", label: "Cancelled", tone: "plain", next: "" };
  return { stage: "other", label: humanize(s), tone: "blue", next: "" };
}

// Preview rows: [{ row_number, data: {...} }] or plain objects. Returns {cols, rows}.
export function previewOf(raw) {
  const sourceRows = itemsOf(raw?.rows ?? raw?.items ?? raw?.preview ?? raw ?? []).filter((r) => r && typeof r === "object");
  const rows = sourceRows.map((r, i) => {
    const input = r.raw_data || r.data || r;
    const normalized = r.normalized_data || {};
    const values = { ...input, ...normalized };
    const accountingDate = normalized.recognized_on || normalized.incurred_on;
    if (accountingDate) {
      values.date = accountingDate;
      delete values.recognized_on;
      delete values.incurred_on;
    }
    return { "Row": r.row_number ?? r.row ?? i + 1, ...values };
  });
  const cols = rows.length ? Object.keys(rows[0]).filter((k) => !/^_|_id$|^errors?$|^status$|^normalized_data$|^raw_data$|^validation_errors$|^created_entity/.test(k)) : [];
  return { cols, rows, sourceRows, summary: raw && !Array.isArray(raw) ? raw : {} };
}

export function errorsOf(raw) {
  return itemsOf(raw?.errors ?? raw ?? []).map((e, i) => ({
    row: e.row_number ?? e.row ?? e.line,
    field: e.column || e.field,
    message: e.message || e.error || e.detail || "This row has a problem.",
    key: i,
  }));
}

export const fileSize = (n) => (n < 1024 ? `${n} bytes` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export { shortDate };
