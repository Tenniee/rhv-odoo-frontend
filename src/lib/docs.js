// frontend/src/lib/docs.js
// Plain words for where a transfer, count or adjustment is up to.
const WORDS = {
  transfer: {
    draft: ["Prepared. Not sent yet", "blue"],
    dispatched: ["On the way. Waiting to be received", "blue"],
    received: ["Received. Done", "plain"],
  },
  count: {
    draft: ["Counting in progress", "blue"],
    submitted: ["Counted. Differences not applied yet", "blue"],
    applied: ["Done. Stock updated", "plain"],
  },
  adjustment: {
    draft: ["Waiting for approval", "blue"],
    approved: ["Approved. Not applied yet", "blue"],
    applied: ["Done. Stock updated", "plain"],
  },
};

export function docStatus(kind, status) {
  const s = String(status || "draft").toLowerCase();
  const w = WORDS[kind]?.[s];
  return w ? { label: w[0], tone: w[1] } : { label: s.replace(/_/g, " "), tone: "blue" };
}

export const numberOf = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));