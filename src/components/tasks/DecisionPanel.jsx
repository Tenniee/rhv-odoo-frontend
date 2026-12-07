// frontend/src/components/tasks/DecisionPanel.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useIdempotencyKey } from "@/lib/idempotency";
import Button from "@/components/ui/Button";
import TextArea from "@/components/ui/TextArea";
import Alert from "@/components/ui/Alert";

// Plain wording for each decision. `needsReason` forces a short note.
const CHOICES = {
  approve: {
    button: "Approve",
    variant: "primary",
    explain: "You are saying YES. This will move forward to the next step.",
    confirm: "Yes, approve it",
    saving: "Approving…",
    needsReason: false,
    noteLabel: "Add a note (you can leave this empty)",
  },
  reject: {
    button: "Reject",
    variant: "secondary",
    explain: "You are saying NO. This will be stopped and the sender will be told.",
    confirm: "Yes, reject it",
    saving: "Rejecting…",
    needsReason: true,
    noteLabel: "Please tell us why you are rejecting it",
  },
  return: {
    button: "Send back for correction",
    variant: "secondary",
    explain: "You are sending this back to the previous person to fix something.",
    confirm: "Yes, send it back",
    saving: "Sending back…",
    needsReason: true,
    noteLabel: "Please tell them what needs to be fixed",
  },
};

// Step 1: pick a decision. Step 2: read it again and confirm.
export default function DecisionPanel({ task, onDone }) {
  const keyFor = useIdempotencyKey();
  const [choice, setChoice] = useState(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const kinds = Object.keys(CHOICES).filter((k) => task.can(k));
  const current = choice ? CHOICES[choice] : null;

  async function confirm() {
    if (saving) return;
    if (current.needsReason && !note.trim()) {
      setError("Please write a short reason in the box before you continue.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      // The server wants "reason" for a rejection and "comment" for the others.
      const body = choice === "reject" ? { reason: note.trim() } : { comment: note.trim() || null };
      const result = await apiFetch(`/workflows/tasks/${task.id}/${choice}`, {
        method: "POST",
        body,
        headers: { "Idempotency-Key": keyFor(`task:${task.id}:${choice}`) },
      });
      onDone(choice, result);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (kinds.length === 0) return null;

  if (!current) {
    return (
      <section className="card" aria-labelledby="decide-heading">
        <h2 className="card-title" id="decide-heading">
          What would you like to do?
        </h2>
        <p className="card-text">Choose one. You will be asked to check it before anything happens.</p>
        <div className="decision-buttons">
          {kinds.map((k) => (
            <Button key={k} variant={CHOICES[k].variant} onClick={() => { setChoice(k); setError(""); }}>
              {CHOICES[k].button}
            </Button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="card review-box" aria-labelledby="review-heading">
      <h2 className="card-title" id="review-heading">
        Please check before you continue
      </h2>
      <p className="review-line">
        <strong>{current.button}:</strong> {task.title}
      </p>
      <p className="card-text">{current.explain}</p>
      <TextArea label={current.noteLabel} value={note} onChange={(e) => setNote(e.target.value)} disabled={saving} />
      <Alert kind="error">{error}</Alert>
      <div className="decision-buttons">
        <Button onClick={confirm} loading={saving} loadingText={current.saving}>
          {current.confirm}
        </Button>
        <Button variant="secondary" onClick={() => { setChoice(null); setError(""); }} disabled={saving}>
          Go back
        </Button>
      </div>
    </section>
  );
}