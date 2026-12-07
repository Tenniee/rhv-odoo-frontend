// frontend/src/lib/requests.js
import { relatedName } from "@/lib/org";
import { humanize } from "@/lib/tasks";

// A supply request, however the API names its parts. If something looks
// empty on screen, add the real field name to the matching line here.
export function requestOf(raw = {}) {
  const r = raw?.request ?? raw ?? {};
  const lines = (r.lines ?? r.items ?? []).map((l) => {
    const requested = Number(l.quantity ?? l.requested_quantity ?? 0);
    const approved = l.approved_quantity != null ? Number(l.approved_quantity) : null;
    const supplied = Number(l.fulfilled_quantity ?? l.supplied_quantity ?? l.issued_quantity ?? 0);
    return {
      productId: l.product_id ?? l.product?.id,
      name: l.product_name || relatedName(l, "product") || l.name || "Item",
      unit: l.unit_name || relatedName(l, "unit"),
      requested,
      supplied,
      remaining: Math.max(0, (approved ?? requested) - supplied),
    };
  });
  const id = r.id ?? r.request_id;
  return {
    id,
    number: r.request_number || r.number || r.reference || (id != null ? `Request ${id}` : "Request"),
    status: String(r.status || "").toLowerCase(),
    departmentId: r.department_id ?? r.department?.id,
    locationId: r.location_id ?? r.from_location_id ?? r.location?.id,
    department: r.department_name || relatedName(r, "department"),
    location: r.location_name || r.from_location_name || relatedName(r, "location"),
    by: r.requested_by_name || r.created_by_name || relatedName(r, "requested_by"),
    reason: r.reason || r.note || r.purpose,
    neededBy: r.needed_by || r.required_date,
    createdAt: r.created_at,
    allowed: r.allowed_actions ?? r.available_actions,
    lines,
    remainingCount: lines.filter((l) => l.remaining > 0).length,
  };
}

// Plain words for where a request is up to, and what happens next.
export function requestStatus(status, remainingCount = 0) {
  const s = String(status || "").toLowerCase();
  if (s === "draft" || !s)
    return { stage: "draft", label: "Draft. Not sent yet", tone: "blue", next: "Check the list, then send it for approval." };
  if (["submitted", "pending", "pending_approval", "awaiting_approval"].includes(s))
    return { stage: "pending", label: "Waiting for manager approval", tone: "blue", next: "A manager needs to approve this request." };
  if (s === "partially_approved")
    return { stage: "pending", label: "Some items approved", tone: "blue", next: "A manager still needs to review the other items. Store can prepare the approved items." };
  if (["approved", "ready", "ready_to_fulfil"].includes(s))
    return { stage: "approved", label: "Approved. Waiting for the Store", tone: "blue", next: "The Store will prepare the items and hand them over." };
  if (["partially_fulfilled", "partial", "partly_fulfilled"].includes(s))
    return {
      stage: "partial",
      label: remainingCount > 0 ? `Partly supplied; ${remainingCount} item${remainingCount === 1 ? "" : "s"} remain` : "Partly supplied",
      tone: "blue",
      next: "The Store will supply the rest when it can.",
    };
  if (["fulfilled", "completed", "supplied"].includes(s))
    return { stage: "fulfilled", label: "Fully supplied", tone: "plain", next: "Nothing more to do. The request can be closed." };
  if (s === "rejected")
    return { stage: "rejected", label: "Rejected", tone: "red", next: "This request was not approved. You can make a new one." };
  if (["cancelled", "canceled"].includes(s))
    return { stage: "cancelled", label: "Cancelled", tone: "plain", next: "This request was stopped. Nothing will be supplied." };
  if (s === "closed") return { stage: "closed", label: "Closed", tone: "plain", next: "This request is finished." };
  return { stage: "other", label: humanize(s), tone: "blue", next: "" };
}

const KNOWN = ["submit", "approve", "reject", "cancel", "fulfil", "close"];
const BY_STAGE = {
  draft: ["submit", "cancel"],
  pending: ["approve", "reject", "cancel"],
  approved: ["fulfil", "close"],
  partial: ["fulfil", "close"],
  fulfilled: ["close"],
};

// Which buttons to show. If the API says which actions are allowed, trust
// that. Otherwise guess from the status, and the API refuses anything the
// person is not allowed to do.
export function allowedActions(request, stage) {
  if (Array.isArray(request.allowed)) return KNOWN.filter((k) => request.allowed.includes(k));
  return BY_STAGE[stage] || [];
}
