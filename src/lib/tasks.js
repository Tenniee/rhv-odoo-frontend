// frontend/src/lib/tasks.js

// Field names follow the workflows router (app/modules/workflows/router.py).

export const humanize = (s) => {
  const t = String(s ?? "").replace(/[_.-]+/g, " ").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
};

export function shortDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d)) return String(value);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const STATUS = {
  pending: { label: "Waiting for you", tone: "amber" },
  approved: { label: "Approved", tone: "green" },
  completed: { label: "Done", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
  cancelled: { label: "Cancelled", tone: "plain" },
  reassigned: { label: "Passed to someone else", tone: "plain" },
  skipped: { label: "Skipped", tone: "plain" },
  active: { label: "In progress", tone: "blue" },
  returned: { label: "Sent back", tone: "amber" },
};
const key = (s) => String(s || "").toLowerCase();
export const statusLabel = (s) => STATUS[key(s)]?.label ?? humanize(s);
export const statusTone = (s) => STATUS[key(s)]?.tone ?? "blue";
export const isFinished = (s) => key(s) !== "pending";
export const listFrom = (data) => (Array.isArray(data) ? data : data?.items ?? []);

// One task, from the list (flat row) or from GET /workflows/tasks/{id} ({task, history, entity, can_act}).
export function normalizeTask(raw = {}) {
  const t = raw?.task ?? raw;
  const entity = raw?.entity ?? null; // plain-language summary of the record being approved (detail only)
  const pending = key(t.status) === "pending";
  const canAct = raw?.can_act !== false && pending;
  const stepText = t.step_key ? `Step: ${humanize(t.step_key)}` : "";
  return {
    id: t.task_id ?? t.id,
    // Detail: entity.title. List: subject (a one-line description sent with each row).
    title: entity?.title || t.subject || t.title || humanize(t.entity_type) || "Task",
    // On the detail page the entity section already shows the details, so keep this to the step.
    concerns: entity ? stepText : t.subject_detail || stepText,
    from: "",
    createdAt: t.started_at,
    dueDate: t.due_at,
    action: t.action_text || "",
    status: t.status,
    instanceId: t.instance_id,
    link: t.link || null,
    stepOrder: t.step_order,
    history: raw?.history ?? [],
    can: (kind) => canAct && (kind !== "return" || Number(t.step_order) > 1),
  };
}

export function decisionMessage(kind) {
  if (kind === "approve") return "Done. You approved it and it has moved to the next step.";
  if (kind === "reject") return "Done. You rejected it and the sender will be told.";
  if (kind === "return") return "Done. It has been sent back to the previous person.";
  return "Done.";
}