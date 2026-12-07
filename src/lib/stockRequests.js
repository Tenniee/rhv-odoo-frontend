// frontend/src/lib/stockRequests.js
const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

// A stock request from GET /stock-requests/{id}:
// { request: {...}, lines: [...], next_action }
export function stockRequestOf(raw = {}) {
  const r = raw?.request ?? raw ?? {};
  const lines = (raw?.lines ?? r.lines ?? []).map((l) => {
    const requested = num(l.requested_qty) ?? 0;
    const approved = num(l.approved_qty);
    const issued = num(l.issued_qty) ?? 0;
    return {
      id: l.id,
      productId: l.product_id,
      unitId: l.unit_id,
      freeText: l.free_text_description || "",
      name: l.product_name || l.free_text_description || "Item",
      unit: l.unit_code || "",
      requested,
      approved,
      issued,
      cancelled: num(l.cancelled_qty) ?? 0,
      remaining: Math.max(0, (approved ?? 0) - issued),
      canApprove: l.can_approve !== false,
    };
  });
  return {
    id: r.id,
    number: r.request_no || (r.id ? `Request ${String(r.id).slice(0, 8)}` : "Request"),
    status: String(r.status || "").toLowerCase(),
    departmentId: r.department_id,
    reason: r.reason,
    requestedBy: r.requested_by,
    createdAt: r.requested_at,
    next: raw?.next_action,
    canReject: r.can_reject !== false,
    lines,
    remainingCount: lines.filter((l) => l.remaining > 0).length,
  };
}

// Which buttons make sense at each stage. The API still refuses anything
// the person is not allowed to do.
const BY_STAGE = {
  draft: ["submit", "cancel"],
  pending: ["approve", "reject", "cancel"],
  approved: ["fulfil"],
  partial: ["approve", "fulfil"],
  fulfilled: ["close"],
  rejected: ["close"],
  cancelled: ["close"],
};
export const stockActions = (stage, status) => {
  if (String(status || "").toLowerCase() === "partially_approved") return ["approve", "fulfil"];
  return BY_STAGE[stage] || [];
};
