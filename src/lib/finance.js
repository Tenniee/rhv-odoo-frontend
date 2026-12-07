// frontend/src/lib/finance.js
import { humanize, shortDate } from "@/lib/tasks";
import { relatedName } from "@/lib/org";

// Field names follow the finance router (app/modules/finance/router.py).

const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

// Some APIs wrap a single record ({bill: {...}}). Unwrap it.
function unwrap(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw || {};
  const keys = Object.keys(raw);
  if (keys.length === 1 && raw[keys[0]] && typeof raw[keys[0]] === "object" && !Array.isArray(raw[keys[0]])) return raw[keys[0]];
  return raw;
}

export const statusKey = (s) => String(s || "").toLowerCase().replace(/[\s-]+/g, "_");

// One finance record, from a list row or from the detail response.
// Detail responses wrap the record: { bill, lines }, { payment, allocations }, { credit, allocations, refunds },
// { expense, adjustments }, { budget, lines }, { receipt, allocations }. Revenue and periods come back plain.
export function financeOf(raw = {}, kind = "") {
  const r = raw?.bill ?? raw?.payment ?? raw?.credit ?? raw?.expense ?? raw?.budget ?? raw?.receipt ?? raw ?? {};
  const id = r.id;
  const allocations = (raw?.allocations ?? []).map((a, i) => ({
    id: a.id ?? i,
    target: a.supplier_reference || a.revenue_label || "Allocation",
    amount: num(a.amount),
    reversed: statusKey(a.status) === "reversed",
  }));
  const allocated = allocations.filter((a) => !a.reversed).reduce((t, a) => t + (a.amount ?? 0), 0);
  const refunds = (raw?.refunds ?? []).map((x, i) => ({ id: x.id ?? i, reference: x.external_reference, amount: num(x.amount), date: x.refunded_at, reason: x.reason }));
  const refunded = num(r.refunded_amount) ?? 0;
  const lines = (raw?.lines ?? []).map((l, i) => ({
    id: l.id ?? i,
    name: l.category || l.description || "Item",
    original: num(l.original_amount),
    revised: num(l.revised_amount),
    quantity: num(l.quantity),
    price: num(l.unit_price),
    total: num(l.line_total),
  }));
  const budgetTotal = kind === "budgets" ? lines.reduce((t, l) => t + (l.revised ?? 0), 0) : null;
  const amount = num(r.total ?? r.amount ?? r.original_amount) ?? budgetTotal;
  const hasAlloc = kind === "payments" || kind === "credits" || kind === "cash-receipts";
  const hasDetail = raw?.allocations != null;
  const left = hasAlloc && amount != null && (hasDetail || r.allocated != null)
    ? amount - (hasDetail ? allocated : num(r.allocated) ?? 0) - (kind === "credits" ? refunded : 0)
    : null;
  return {
    id,
    number: r.bill_no || r.payment_reference || r.credit_reference || r.receipt_reference || r.reference || r.name || r.description || "Record",
    status: statusKey(r.status),
    amount,
    unallocated: left,
    balance: num(r.outstanding),
    supplierId: r.supplier_id,
    supplier: r.supplier_name || "",
    department: r.department_name || "",
    period: r.period_name || "",
    date: r.bill_date || r.paid_at || r.received_at || r.recognized_on || r.incurred_on || r.starts_on,
    due: r.due_date,
    endDate: r.ends_on,
    description: r.description,
    reference: r.supplier_reference && r.supplier_reference !== r.bill_no ? r.supplier_reference : r.reference,
    delivery: statusKey(r.delivery_status),
    allocations,
    refunds,
    lines,
    raw: r,
  };
}

// "Delivered", "Partly delivered" or nothing, for a bill linked to a purchase order.
export function deliveryText(d) {
  if (d === "delivered") return "All of it has been delivered";
  if (d === "partly_delivered") return "Only part of it has been delivered";
  return "";
}

// Plain words for where something is up to.
export function financeStatus(kind, status) {
  const s = statusKey(status);
  const review = kind === "revenue" || kind === "expenses";
  if (!s || s === "draft")
    return review
      ? { label: "Draft. Needs finance review", tone: "red", next: "Finance needs to check this entry before it counts." }
      : { label: "Draft. Not sent yet", tone: "blue", next: "Check the details, then send it on." };
  if (["submitted", "pending", "pending_approval", "awaiting_approval"].includes(s))
    return { label: "Waiting for approval", tone: "blue", next: kind === "bills" ? "Check it against the order and delivery. If it cannot be matched, a manager can approve it as an exception, with a reason." : "A manager needs to approve this." };
  if (s === "matched") return { label: "Matched to the order and delivery", tone: "blue", next: "It can now be approved." };
  if (s === "recorded") return { label: "Recorded", tone: "blue", next: "" };
  if (["mismatch", "mismatched", "match_failed", "exception", "needs_exception", "exception_required"].includes(s))
    return { label: "Does not match. Needs a decision", tone: "red", next: "The amounts do not agree with the order or delivery. A manager can approve it as an exception, with a reason." };
  if (s === "exception_approved") return { label: "Approved as an exception", tone: "blue", next: "" };
  if (s === "approved") return { label: "Approved", tone: "blue", next: kind === "bills" ? "Ready for payment. Record a payment, then use it to pay this bill." : "" };
  if (s === "posted") return { label: "Posted", tone: "plain", next: "" };
  if (["partially_paid", "partially_allocated", "partial"].includes(s)) return { label: "Partly settled", tone: "blue", next: "" };
  if (["paid", "allocated", "fully_allocated", "settled", "completed"].includes(s)) return { label: "Fully settled", tone: "plain", next: "" };
  if (["open", "active"].includes(s)) return { label: "Open", tone: "blue", next: "" };
  if (["closed"].includes(s)) return { label: "Closed", tone: "plain", next: "" };
  if (["reversed"].includes(s)) return { label: "Reversed", tone: "red", next: "This was undone." };
  if (["cancelled", "canceled", "rejected"].includes(s)) return { label: humanize(s), tone: "red", next: "" };
  return { label: humanize(s), tone: "blue", next: "" };
}

// Plain words for the matching check on a bill.
export function matchingText(m) {
  if (!m) return "";
  if (["matched", "ok", "passed"].includes(m)) return "Matches the order and delivery";
  if (["mismatch", "mismatched", "failed", "match_failed"].includes(m)) return "Does not match the order or delivery";
  if (["pending", "not_checked", "unmatched", "none"].includes(m)) return "Not checked yet";
  return humanize(m);
}

// Building blocks for the buttons.
const go = (button, explain, extra = {}) => ({
  button,
  variant: "primary",
  explain,
  confirm: `Yes, ${button.toLowerCase()}`,
  saving: "Saving…",
  note: "none",
  done: `Done: ${button.toLowerCase()}.`,
  ...extra,
});
const undo = (button, explain) =>
  go(button, explain, {
    variant: "secondary",
    note: "required",
    noteLabel: "Please tell us why (needed)",
  });

export const FINANCE_ACTIONS = {
  submit: go("Send for approval", "This sends it to the manager. It cannot be changed after it is sent."),
  approve: go("Approve", "You are saying YES. Please check the amounts first.", { note: "optional", noteLabel: "Add a note (you can leave this empty)" }),
  match: go("Check against order and delivery", "We will compare this bill with the purchase order and the goods received."),
  "approve-exception": go("Approve as an exception", "The bill does not match, but you are allowing it to go ahead. A reason is needed.", {
    note: "required",
    noteLabel: "Why is it right to approve this? (needed)",
  }),
  post: go("Post", "This makes the entry count in the books. Please check it first."),
  close: go("Close this period", "No more entries can be added to a closed period. Please be sure.", { variant: "secondary" }),
  reverse: undo("Reverse", "This undoes it and cannot be undone itself."),
};