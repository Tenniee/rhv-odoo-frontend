// frontend/src/lib/procurement.js
import { relatedName } from "@/lib/org";
import { humanize, shortDate } from "@/lib/tasks";

// Field names follow the procurement router (app/modules/procurement/router.py).

const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

/* ---------- Purchase requests (use requestOf() from lib/requests.js for the record) ---------- */

// GET /procurement/requests/{id} -> { request, lines }. The list returns flat rows.
export function purchaseRequestOf(raw = {}) {
  const r = raw?.request ?? raw ?? {};
  const lines = (raw?.lines ?? r.lines ?? []).map((l) => ({
    id: l.id,
    productId: l.product_id,
    unitId: l.unit_id,
    name: l.product_name || l.description || "Item",
    batchTracking: l.batch_tracking || "none",
    unit: l.unit_code || "",
    requested: num(l.quantity) ?? 0,
    price: num(l.estimated_unit_price),
  }));
  return {
    id: r.id,
    number: r.request_no || (r.id ? `Request ${String(r.id).slice(0, 8)}` : "Request"),
    status: String(r.status || "").toLowerCase(),
    departmentId: r.department_id,
    department: r.department_name || "",
    createdAt: r.requested_at,
    lineCount: r.line_count != null ? Number(r.line_count) : lines.length,
    lines,
  };
}

export function purchaseRequestStatus(status) {
  const s = String(status || "").toLowerCase();
  if (s === "draft" || !s)
    return { stage: "draft", label: "Draft. Not sent yet", tone: "blue", next: "Check the list, then send it for approval." };
  if (["submitted", "pending", "pending_approval", "awaiting_approval"].includes(s))
    return { stage: "pending", label: "Waiting for approval", tone: "blue", next: "A manager needs to approve this request." };
  if (["approved", "ready_for_quotation", "quotation"].includes(s))
    return {
      stage: "approved",
      label: "Approved. Ready for supplier quotes",
      tone: "blue",
      next: "Ask suppliers for their prices, record each quote below, then choose the best one.",
    };
  if (["quoted", "quotation_selected", "supplier_selected"].includes(s))
    return { stage: "quoted", label: "Supplier chosen", tone: "blue", next: "Create a purchase order for the supplier you chose." };
  if (["ordered", "converted", "completed", "closed"].includes(s))
    return { stage: "ordered", label: "Order placed", tone: "plain", next: "A purchase order has been created. Nothing more to do here." };
  if (s === "rejected")
    return { stage: "rejected", label: "Rejected", tone: "red", next: "This request was not approved. You can make a new one." };
  if (["cancelled", "canceled"].includes(s))
    return { stage: "cancelled", label: "Cancelled", tone: "plain", next: "This request was stopped." };
  return { stage: "other", label: humanize(s), tone: "blue", next: "" };
}

export const PURCHASE_REQUEST_ACTIONS = {
  submit: {
    button: "Send for approval",
    variant: "primary",
    explain: "This sends the request to the manager. It cannot be changed after it is sent.",
    confirm: "Yes, send it",
    saving: "Sending…",
    note: "none",
    done: "The request has been sent for approval.",
  },
  approve: {
    button: "Approve",
    variant: "primary",
    explain: "You are saying YES. Suppliers can now be asked for their prices.",
    confirm: "Yes, approve it",
    saving: "Approving…",
    note: "optional",
    noteLabel: "Add a note (you can leave this empty)",
    done: "You approved this request.",
  },
  reject: {
    button: "Reject",
    variant: "secondary",
    explain: "You are saying NO. The person who asked will be told.",
    confirm: "Yes, reject it",
    saving: "Rejecting…",
    note: "required",
    noteLabel: "Please tell us why you are rejecting it (needed)",
    done: "You rejected this request.",
  },
  cancel: {
    button: "Cancel this request",
    variant: "secondary",
    explain: "This request will be stopped.",
    confirm: "Yes, cancel it",
    saving: "Cancelling…",
    note: "optional",
    noteLabel: "Add a note (you can leave this empty)",
    done: "This request has been cancelled.",
  },
};
export const PURCHASE_REQUEST_BY_STAGE = {
  draft: ["submit", "cancel"],
  pending: ["approve", "reject", "cancel"],
  approved: ["cancel"],
};

/* ---------- Supplier quotes ---------- */

// One row of GET /procurement/requests/{id}/quotations
export function quoteOf(raw = {}) {
  const q = raw?.quotation ?? raw ?? {};
  const status = String(q.status || "").toLowerCase();
  return {
    id: q.id,
    supplierId: q.supplier_id,
    supplier: q.supplier_name || "Supplier",
    price: num(q.total),
    reference: q.quotation_ref || "",
    validUntil: q.valid_until ? shortDate(q.valid_until) : "",
    selected: status === "selected",
    declined: status === "declined",
  };
}

/* ---------- Purchase orders ---------- */

// GET /procurement/purchase-orders/{id} -> { order, lines }. The list returns flat rows.
export function orderOf(raw = {}) {
  const o = raw?.order ?? raw ?? {};
  const lines = (raw?.lines ?? []).map((l) => ({
    id: l.id,
    productId: l.product_id,
    unitId: l.unit_id,
    requestLineId: l.purchase_request_line_id,
    name: l.product_name || l.description || "Item",
    batchTracking: l.batch_tracking || "none",
    unit: l.unit_code || "",
    ordered: num(l.ordered_qty) ?? 0,
    received: num(l.received_qty) ?? 0,
    price: num(l.unit_price),
  }));
  const sum = lines.reduce((t, l) => t + l.ordered * (l.price ?? 0), 0);
  return {
    id: o.id,
    number: o.po_no || (o.id ? `Order ${String(o.id).slice(0, 8)}` : "Order"),
    status: String(o.status || "").toLowerCase(),
    supplierId: o.supplier_id,
    supplier: o.supplier_name || "",
    createdAt: o.ordered_at,
    total: num(o.total_amount) ?? (sum > 0 ? sum : null),
    lines,
    stillDue: lines.length ? lines.filter((l) => l.ordered - l.received > 0).length : null,
  };
}

export function orderStatus(status, stillDue = 0) {
  const s = String(status || "").toLowerCase();
  if (s === "draft" || !s)
    return { stage: "draft", label: "Draft. Not approved yet", tone: "blue", next: "Check the details, then approve the order." };
  if (["approved", "pending_issue"].includes(s))
    return { stage: "approved", label: "Approved. Not sent to the supplier yet", tone: "blue", next: "Send it to the supplier, then press “Mark as sent”." };
  if (["issued", "sent", "ordered"].includes(s))
    return { stage: "issued", label: "Sent to supplier. Waiting for delivery", tone: "blue", next: "When the goods arrive, press “Record goods received”." };
  if (["partially_received", "partial", "partly_received"].includes(s))
    return {
      stage: "partial",
      label: stillDue > 0 ? `Partly delivered; ${stillDue} item${stillDue === 1 ? "" : "s"} still due` : "Partly delivered",
      tone: "blue",
      next: "Record the rest when it arrives.",
    };
  if (["received", "completed", "fully_received", "closed"].includes(s))
    return { stage: "received", label: "Fully delivered", tone: "plain", next: "Everything has arrived. Nothing more to do." };
  if (["cancelled", "canceled"].includes(s))
    return { stage: "cancelled", label: "Cancelled", tone: "plain", next: "This order was stopped." };
  return { stage: "other", label: humanize(s), tone: "blue", next: "" };
}

export const ORDER_ACTIONS = {
  approve: {
    button: "Approve this order",
    variant: "primary",
    explain: "You are saying YES to this order and the prices on it.",
    confirm: "Yes, approve it",
    saving: "Approving…",
    note: "optional",
    noteLabel: "Add a note (you can leave this empty)",
    done: "The order has been approved.",
  },
  issue: {
    button: "Mark as sent to supplier",
    variant: "primary",
    explain: "Use this once the order has been sent to the supplier.",
    confirm: "Yes, it has been sent",
    saving: "Saving…",
    note: "none",
    done: "The order is now marked as sent to the supplier.",
  },
  cancel: {
    button: "Cancel this order",
    variant: "secondary",
    explain: "This order will be stopped.",
    confirm: "Yes, cancel it",
    saving: "Cancelling…",
    note: "optional",
    noteLabel: "Add a note (you can leave this empty)",
    done: "The order has been cancelled.",
  },
};
export const ORDER_BY_STAGE = {
  draft: ["approve", "cancel"],
  approved: ["issue", "cancel"],
};

/* ---------- Goods received ---------- */

// GET /procurement/goods-receipts/{id} -> { receipt, lines }
export function receiptOf(raw = {}) {
  const g = raw?.receipt ?? raw ?? {};
  const confirmed = String(g.status || "").toLowerCase() === "confirmed";
  return {
    id: g.id,
    number: g.receipt_no || (g.id ? `Goods received ${String(g.id).slice(0, 8)}` : "Goods received"),
    status: String(g.status || "").toLowerCase(),
    orderId: g.purchase_order_id,
    orderNumber: g.po_no || "",
    supplier: g.supplier_name || "",
    location: g.location_name || "",
    reference: "",
    createdAt: g.received_at,
    lines: (raw?.lines ?? []).map((l) => {
      const received = num(l.received_qty) ?? 0;
      const accepted = num(l.accepted_qty) ?? 0;
      // What was still due on the order before this delivery.
      const orderedTotal = num(l.ordered_qty);
      const alreadyIn = (num(l.order_received_qty) ?? 0) - (confirmed ? accepted : 0);
      return {
        name: l.product_name || "Item",
        unit: l.unit_code || "",
        batchNumber: l.batch_no || "",
        expiryDate: l.expiry_date || null,
        ordered: orderedTotal == null ? null : Math.max(0, orderedTotal - alreadyIn),
        received,
        accepted,
      };
    }),
  };
}

// What does not match on one line? Plain sentences, or "" when it all matches.
export function lineDifference(l) {
  const bits = [];
  if (l.ordered != null && l.received < l.ordered) bits.push(`Short by ${l.ordered - l.received}`);
  if (l.ordered != null && l.received > l.ordered) bits.push(`${l.received - l.ordered} more than ordered`);
  if (l.accepted < l.received) bits.push(`${l.received - l.accepted} not accepted`);
  return bits.join(" · ");
}

export function receiptStatus(status) {
  const s = String(status || "").toLowerCase();
  if (s === "draft" || !s)
    return { stage: "draft", label: "Prepared. Not submitted yet", tone: "blue", next: "Check the numbers below, then submit it." };
  if (["submitted", "pending", "pending_confirmation"].includes(s))
    return { stage: "submitted", label: "Waiting for confirmation", tone: "blue", next: "Check the numbers below, then confirm. Confirming adds the accepted items to stock." };
  if (["confirmed", "completed", "posted"].includes(s))
    return { stage: "confirmed", label: "Confirmed. Added to stock", tone: "plain", next: "Nothing more to do." };
  if (["cancelled", "canceled", "rejected"].includes(s))
    return { stage: "cancelled", label: humanize(s), tone: "red", next: "" };
  return { stage: "other", label: humanize(s), tone: "blue", next: "" };
}

export const RECEIPT_ACTIONS = {
  submit: {
    button: "Submit for confirmation",
    variant: "primary",
    explain: "This tells the person in charge that the goods have arrived and are ready to be checked.",
    confirm: "Yes, submit it",
    saving: "Submitting…",
    note: "none",
    done: "Submitted. It is now waiting to be confirmed.",
  },
  confirm: {
    button: "Confirm and add to stock",
    variant: "primary",
    explain: "This adds the accepted items to stock. Please check the numbers above first.",
    confirm: "Yes, add to stock",
    saving: "Adding to stock…",
    note: "none",
    done: "Confirmed. The accepted items have been added to stock.",
  },
};
export const RECEIPT_BY_STAGE = {
  draft: ["submit"],
  submitted: ["confirm"],
};
