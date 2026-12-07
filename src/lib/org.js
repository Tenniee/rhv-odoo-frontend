// frontend/src/lib/org.js

// Lists may come back as an array or wrapped in {items}, {results}, etc.
export function itemsOf(data) {
  if (Array.isArray(data)) return data;
  return (
    data?.items ?? data?.results ?? data?.users ?? data?.roles ?? data?.sessions ?? data?.delegations ?? data?.employees ?? data?.departments ?? data?.locations ?? data?.data ?? []
  );
}

// A person's name from whatever the API gives us.
export function fullName(p) {
  if (!p) return "";
  if (typeof p === "string") return p;
  return (
    p.full_name || p.name || [p.first_name, p.last_name].filter(Boolean).join(" ") || p.username || ""
  );
}

// A name for a drop-down choice: a person or thing's name, or a number such as PO-0007.
export function labelOf(r) {
  return (
    fullName(r) || r?.order_number || r?.po_number || r?.bill_number || r?.issue_number || r?.return_number || r?.payment_number || r?.number || r?.reference || r?.code || (r?.id != null ? `#${r.id}` : "")
  );
}

export function departmentName(e) {
  if (!e) return "";
  if (e.department_name) return e.department_name;
  const d = e.department;
  return typeof d === "string" ? d : d?.name || "";
}

// Single records may come back plain or wrapped ({department: {...}}).
export function recordOf(data) {
  return data?.department ?? data?.employee ?? data?.location ?? data ?? null;
}

// Turn the form's text boxes into the body we send to the API.
// - On create, empty optional boxes are left out.
// - On edit, an emptied optional box is sent as null so it can be cleared.
export function toPayload(values, fields, mode, options = {}) {
  const out = {};
  for (const f of fields) {
    let v = values[f.key];
    if (typeof v === "string") v = v.trim();
    if (v === "" || v == null) {
      if (mode === "edit" && !f.required) out[f.key] = null;
      continue;
    }
    if (f.type === "number") v = Number(v);
    if (f.type === "select") {
      const opt = (options[f.key] || []).find((o) => String(o.id) === String(v));
      if (opt) v = opt.id; // keep the id's original type (number or text)
    }
    out[f.key] = v;
  }
  return out;
}

// Starting values for the edit form, from a saved record.
export function toInitial(record, fields) {
  const out = {};
  for (const f of fields) {
    const nested = record?.[f.key.replace(/_id$/, "")];
    out[f.key] = record?.[f.key] ?? (nested && typeof nested === "object" ? nested.id : undefined);
  }
  return out;
}

// "Category" shown from {category_name} or {category: {name}}.
export function relatedName(record, base) {
  if (!record) return "";
  const v = record[`${base}_name`] ?? record[base];
  return typeof v === "string" ? v : v?.name || "";
}