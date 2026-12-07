// frontend/src/components/hr/LeaveActions.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { LEAVE_ACTIONS, LEAVE_BY_STAGE } from "@/lib/hr";
import { useAccess } from "@/lib/access";
import { useIdempotencyKey } from "@/lib/idempotency";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextArea from "@/components/ui/TextArea";

// Approve / reject / cancel a leave request, with a "check before you confirm" step.
export default function LeaveActions({ stage, base, subject, department, reload, onDone }) {
  const keyFor = useIdempotencyKey();
  const { can } = useAccess();
  const [open, setOpen] = useState(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Approving or rejecting needs HR rights for THIS person's department. Cancelling is left open (owner or HR).
  const keys = (LEAVE_BY_STAGE[stage] ?? []).filter((k) => k === "cancel" || can("hr.manage", { departmentId: department }));
  if (!keys.length) return null;
  const cfg = open ? LEAVE_ACTIONS[open] : null;

  async function run() {
    if (saving) return;
    if (cfg.needsReason && !reason.trim()) return setError("Please write a reason first.");
    setSaving(true);
    setError("");
    try {
      const opts = { method: "POST" };
      if (open === "approve") opts.headers = { "Idempotency-Key": keyFor(`${base}:approve`) };
      else opts.body = { reason: reason.trim() || null };
      await apiFetch(`${base}/${open}`, opts);
      onDone?.(cfg.done);
      setOpen(null);
      setReason("");
      reload?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2 className="card-title">What would you like to do?</h2>
      {!open ? (
        <div className="decision-buttons">
          {keys.map((k) => (
            <Button key={k} variant={LEAVE_ACTIONS[k].variant} onClick={() => setOpen(k)}>
              {LEAVE_ACTIONS[k].button}
            </Button>
          ))}
        </div>
      ) : (
        <div className="form-stack">
          <p className="card-text">
            <strong>{subject}</strong>
          </p>
          <div className="next-step">{cfg.explain}</div>
          {open !== "approve" && <TextArea label={cfg.reasonLabel} value={reason} onChange={(e) => setReason(e.target.value)} disabled={saving} />}
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={run} loading={saving} loadingText={cfg.saving}>
              {cfg.confirm}
            </Button>
            <Button variant="secondary" onClick={() => { setOpen(null); setError(""); }} disabled={saving}>
              Go back
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}