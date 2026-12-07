// frontend/src/lib/hr.js
import { humanize } from "@/lib/tasks";
import { fullName } from "@/lib/org";

// Field names follow the HR router (app/modules/hr/router.py).
// Leave works like a bank: an ENTITLEMENT (e.g. "Annual leave 2026, 20 days") is granted by a
// POLICY, and every approved request or correction is a line in its ledger.

const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

export function daysText(n, unit = "day") {
  const v = num(n);
  if (v == null) return "";
  const word = String(unit || "day").replace(/s$/, "");
  return `${v} ${Math.abs(v) === 1 ? word : `${word}s`}`;
}

// Whole calendar days from first to last day, both included. null if the dates are wrong.
export function daysBetween(start, end) {
  if (!start || !end) return null;
  const a = new Date(`${start}T00:00:00Z`);
  const b = new Date(`${end}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return null;
  return Math.round((b - a) / 86400000) + 1;
}

// One row of GET /hr/leave-balances/{employee} (also fits a leave entitlement row).
export function balanceOf(raw = {}) {
  const unit = raw.unit || "day";
  return {
    id: raw.entitlement_id ?? raw.id,
    entitlementId: raw.entitlement_id ?? raw.id,
    name: raw.policy_name || "Leave",
    year: raw.entitlement_year,
    unit,
    granted: num(raw.granted_amount),
    remaining: num(raw.remaining ?? raw.balance),
    used: num(raw.used_amount) ?? (num(raw.granted_amount) != null && num(raw.remaining ?? raw.balance) != null ? num(raw.granted_amount) - num(raw.remaining ?? raw.balance) : null),
    startsOn: raw.starts_on,
    endsOn: raw.ends_on,
    label: `${raw.policy_name || "Leave"}${raw.entitlement_year ? ` ${raw.entitlement_year}` : ""}`,
  };
}

// One entitlement, from the list or from GET /hr/leave-entitlements/{id}.
export function entitlementOf(raw = {}) {
  const b = balanceOf(raw);
  return {
    ...b,
    id: raw.id,
    employeeId: raw.employee_id,
    employee: fullName(raw) || raw.employee_no || "",
    employeeNo: raw.employee_no || "",
    policyId: raw.policy_id,
  };
}

const LEDGER_WORDS = {
  grant: "Days given",
  deduction: "Leave taken",
  adjustment: "Correction",
  reversal: "Leave given back",
};
export function ledgerOf(raw = {}, i = 0) {
  const amount = num(raw.amount) ?? 0;
  return {
    id: raw.id ?? i,
    what: LEDGER_WORDS[raw.entry_type] || humanize(raw.entry_type || "Entry"),
    amount,
    when: raw.created_at,
    entitlementId: raw.entitlement_id,
    requestId: raw.request_id,
  };
}

export const leaveStatus = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "draft") return { stage: "draft", label: "Not sent yet", tone: "plain", next: "" };
  if (s === "submitted") return { stage: "pending", label: "Waiting for approval", tone: "amber", next: "A manager needs to approve or reject this leave." };
  if (s === "approved") return { stage: "approved", label: "Approved", tone: "green", next: "The days have been taken off the leave balance." };
  if (s === "rejected") return { stage: "rejected", label: "Not approved", tone: "red", next: "" };
  if (s === "cancelled") return { stage: "cancelled", label: "Cancelled", tone: "plain", next: "" };
  return { stage: "other", label: humanize(s), tone: "blue", next: "" };
};

// A leave request, from the list or from GET /hr/leave-requests/{id} ({request, periods, decision}).
export function leaveOf(raw = {}) {
  const r = raw?.request ?? raw ?? {};
  const periods = (raw?.periods ?? []).map((p, i) => ({ id: i, start: p.starts_on, end: p.ends_on, amount: num(p.amount) }));
  const start = periods[0]?.start ?? r.starts_on;
  const end = periods.length ? periods[periods.length - 1].end : undefined;
  return {
    id: r.id,
    number: "Leave request",
    employeeId: r.employee_id,
    departmentId: r.department_id,
    employee: fullName(r) || r.employee_no || "",
    employeeNo: r.employee_no || "",
    entitlementId: r.entitlement_id,
    type: r.policy_name || "",
    unit: r.unit || "day",
    status: r.status,
    days: num(r.requested_amount),
    remaining: num(r.remaining),
    start,
    end,
    periods,
    createdAt: r.submitted_at,
    decisionNote: raw?.decision?.note || "",
    decidedAt: raw?.decision?.occurred_at || "",
    allowed: r.allowed_actions,
  };
}

// Actions are sent by LeaveActions.jsx (approve needs an Idempotency-Key, reject needs a reason).
export const LEAVE_ACTIONS = {
  approve: {
    button: "Approve",
    variant: "primary",
    explain: "You are saying YES. The days will be taken off their leave balance.",
    confirm: "Yes, approve it",
    saving: "Approving…",
    done: "You approved this leave.",
  },
  reject: {
    button: "Reject",
    variant: "secondary",
    explain: "You are saying NO. Their leave days are not touched.",
    confirm: "Yes, reject it",
    saving: "Rejecting…",
    needsReason: true,
    reasonLabel: "Please tell us why you are saying no (needed)",
    done: "You rejected this leave.",
  },
  cancel: {
    button: "Cancel this request",
    variant: "secondary",
    explain: "This leave request will be stopped.",
    confirm: "Yes, cancel it",
    saving: "Cancelling…",
    reasonLabel: "Add a note (you can leave this empty)",
    done: "This leave request has been cancelled.",
  },
};
export const LEAVE_BY_STAGE = {
  draft: ["cancel"],
  pending: ["approve", "reject", "cancel"],
};

export const HR_REPORTS = {
  leave: { title: "Leave summary", text: "Leave given, taken and left, and requests waiting." },
  headcount: { title: "Number of staff", text: "How many people work here now, by department." },
};