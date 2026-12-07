// frontend/src/components/common/ActionPanel.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { useIdempotencyKey } from "@/lib/idempotency";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextArea from "@/components/ui/TextArea";

// The "choose, check, confirm" panel used for approvals and similar steps.
//
//   keys       which actions to offer, e.g. ["approve", "reject"]
//   config     words for each action (see lib/procurement.js for the shape).
//              Optional `noteKey` names the field the note is sent in (default "reason",
//              which is what the stock, procurement, finance and HR routers expect).
//   base       the record's address. Each action is sent to `${base}/${action}`.
//   subject    what the action is about, shown on the check screen
//   statusWord turns a returned status into plain words (optional)
//   permission which permission is needed for these actions (optional). A config entry can set its own
//              `permission`, which wins. department / location say whose record it is, so a manager of
//              one department does not see approve buttons for another department.
//
// Every action is sent with an Idempotency-Key, so clicking twice never does the thing twice.
// Routes that do not need the header simply ignore it.
export default function ActionPanel({ keys: offered, config, base, subject, reload, onDone, statusWord, permission, department, location }) {
  const { can } = useAccess();
  const keyFor = useIdempotencyKey();
  const [choice, setChoice] = useState(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const keys = (offered || []).filter((k) => {
    const code = config[k]?.permission ?? permission;
    return !code || can(code, { departmentId: department, locationId: location });
  });
  if (keys.length === 0) return null;
  const cfg = choice ? config[choice] : null;

  function pick(key) {
    setChoice(key);
    setNote("");
    setError("");
  }

  async function confirm() {
    if (saving) return;
    if (cfg.note === "required" && !note.trim()) {
      setError("Please write a short reason before you continue.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await apiFetch(`${base}/${choice}`, {
        method: "POST",
        body: cfg.note === "none" ? undefined : { [cfg.noteKey || "reason"]: note.trim() || null },
        headers: { "Idempotency-Key": keyFor(`${base}:${choice}`) },
      });
      const now = result?.status && statusWord ? ` It is now: ${statusWord(result.status)}.` : "";
      onDone(`${result?.message || cfg.done}${now}`);
      setChoice(null);
      await reload();
    } catch (err) {
      // Keep the note so nothing has to be typed again.
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!cfg) {
    return (
      <section className="card" aria-labelledby="next-step">
        <h2 className="card-title" id="next-step">
          What would you like to do?
        </h2>
        <div className="decision-buttons">
          {keys.map((k) => (
            <Button key={k} variant={config[k].variant} onClick={() => pick(k)}>
              {config[k].button}
            </Button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="card review-box" aria-labelledby="check-first">
      <h2 className="card-title" id="check-first">
        Please check before you continue
      </h2>
      <p className="review-line">
        <strong>{cfg.button}:</strong> {subject}
      </p>
      <p className="card-text">{cfg.explain}</p>

      {cfg.note !== "none" && (
        <TextArea label={cfg.noteLabel} value={note} onChange={(e) => setNote(e.target.value)} disabled={saving} />
      )}

      <Alert kind="error">{error}</Alert>

      <div className="decision-buttons">
        <Button onClick={confirm} loading={saving} loadingText={cfg.saving}>
          {cfg.confirm}
        </Button>
        <Button variant="secondary" onClick={() => setChoice(null)} disabled={saving}>
          Go back
        </Button>
      </div>
    </section>
  );
}

// Which buttons to show: trust the API's list if it sends one, otherwise guess
// from the stage. The API still refuses anything the person is not allowed to do.
export function pickActions(allowed, stage, byStage, config) {
  const known = Object.keys(config);
  if (Array.isArray(allowed)) return known.filter((k) => allowed.includes(k));
  return (byStage[stage] || []).filter((k) => known.includes(k));
}