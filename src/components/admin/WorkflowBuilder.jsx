// frontend/src/components/admin/WorkflowBuilder.jsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "@/components/admin/workflow-builder.css";
import { apiFetch } from "@/lib/api";
import { itemsOf, labelOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import { newUid, stepFromApi, stepProblems, stepsToApi } from "@/lib/admin";
import ConfirmBox from "@/components/admin/ConfirmBox";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

const TEMPLATES = [
  { icon: "①", title: "One approval", text: "A single person signs off", count: 1 },
  { icon: "②", title: "Two approvals", text: "A manager, then a second check", count: 2 },
  { icon: "③", title: "Three approvals", text: "A longer chain of sign-offs", count: 3 },
];

const blank = (n) => ({ uid: newUid(), title: n ? `Approval ${n}` : "", key: "", kind: "role", roleId: "", permissionId: "", note: "", order: n });

// The visual step builder. Steps run top to bottom, one after the other.
//   versionId   the version being shown
//   editable    true only for a draft
//   triggerKey  the event that starts this version (trigger_key from the API), or null
export default function WorkflowBuilder({ versionId, editable, workflowName, triggerKey, onChanged }) {
  const detail = useGet(`/admin/workflows/versions/${versionId}`);
  const roles = useGet("/roles");
  const perms = useGet("/permissions");
  const triggers = useGet("/admin/workflows/triggers");

  const roleOptions = useMemo(() => itemsOf(roles.data).map((r) => ({ id: r.id, label: labelOf(r) })), [roles.data]);
  const permOptions = useMemo(
    () =>
      itemsOf(perms.data?.permissions ?? perms.data)
        .filter((p) => p && typeof p === "object" && p.id != null)
        .map((p) => ({ id: p.id, label: p.description || p.label || p.code || p.name })),
    [perms.data]
  );
  // The events the backend knows how to fire, as { id: "stock_request.submitted", label: "A stock request is submitted" }.
  const triggerOptions = useMemo(() => (triggers.data?.items ?? []).map((t) => ({ id: t.key, label: t.label })), [triggers.data]);

  const [steps, setSteps] = useState([]);
  const [saved, setSaved] = useState("[]");
  const [trigger, setTrigger] = useState(triggerKey ?? ""); // "" means "nothing starts it"
  const [savedTrigger, setSavedTrigger] = useState(triggerKey ?? "");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showProblems, setShowProblems] = useState(false);
  const [flash, setFlash] = useState("");
  const lastCard = useRef(null);

  // Take the steps from the server once they arrive (or settle for none).
  useEffect(() => {
    if (detail.loading || ready) return;
    const list = Array.isArray(detail.data) ? detail.data : detail.data?.steps ?? [];
    const mapped = [...list].sort((a, b) => (a.step_order ?? 0) - (b.step_order ?? 0)).map(stepFromApi);
    setSteps(mapped);
    setSaved(JSON.stringify(mapped));
    setReady(true);
  }, [detail.loading, detail.data, ready]);

  const dirty = ready && (JSON.stringify(steps) !== saved || trigger !== savedTrigger);
  const problems = stepProblems(steps);
  const triggerLabel = triggerOptions.find((o) => o.id === trigger)?.label || "";
  const patch = (uid, change) => setSteps((all) => all.map((s) => (s.uid === uid ? { ...s, ...change } : s)));
  const move = (i, d) =>
    setSteps((all) => {
      const next = [...all];
      const j = i + d;
      if (j < 0 || j >= next.length) return all;
      [next[i], next[j]] = [next[j], next[i]];
      setFlash(next[j].uid);
      setTimeout(() => setFlash(""), 700);
      return next;
    });
  const remove = (uid) => setSteps((all) => all.filter((s) => s.uid !== uid));
  const add = () => {
    const s = blank(steps.length + 1);
    setSteps((all) => [...all, s]);
    setFlash(s.uid);
    setTimeout(() => {
      setFlash("");
      lastCard.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  };
  const useTemplate = (n) => setSteps(Array.from({ length: n }, (_, i) => blank(i + 1)));

  // Publishing reads the trigger stored in the database, so it must be saved BEFORE the publish call.
  async function saveTrigger() {
    await apiFetch(`/admin/workflows/versions/${versionId}/trigger`, { method: "PUT", body: { trigger_key: trigger || null } });
    setSavedTrigger(trigger);
  }

  async function save() {
    setShowProblems(true);
    if (problems.length) return false;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await saveTrigger();
      await apiFetch(`/admin/workflows/versions/${versionId}/steps`, { method: "PUT", body: { steps: stepsToApi(steps) } });
      setSaved(JSON.stringify(steps));
      setMessage("Saved. Your steps and start event are stored as a draft.");
      onChanged?.();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveAndPublish() {
    setShowProblems(true);
    if (problems.length) throw new Error(problems[0]);
    await saveTrigger();
    await apiFetch(`/admin/workflows/versions/${versionId}/steps`, { method: "PUT", body: { steps: stepsToApi(steps) } });
    setSaved(JSON.stringify(steps));
    await apiFetch(`/admin/workflows/versions/${versionId}/publish`, { method: "POST" });
    onChanged?.();
    return trigger
      ? "Published. New requests now follow this workflow."
      : "Published, but no start event is set, so nothing will start this workflow by itself.";
  }

  if (detail.loading || !ready)
    return (
      <section className="card wf-loading" aria-busy="true">
        <span className="spinner" aria-hidden="true" /> Loading the steps…
      </section>
    );

  const roleName = (id) => roleOptions.find((o) => String(o.id) === String(id))?.label;
  const permName = (id) => permOptions.find((o) => String(o.id) === String(id))?.label;
  const who = (s) => (s.kind === "role" ? roleName(s.roleId) : permName(s.permissionId)) || "";

  return (
    <div className="wf">
      {detail.error && editable && (
        <Alert kind="error">
          {`We could not load the saved steps (${detail.error}). If you save now, the steps below will replace whatever is stored.`}
        </Alert>
      )}
      {editable && triggers.error && (
        <Alert kind="error">{`We could not load the list of start events (${triggers.error}). You can still build steps, but you cannot choose what starts the workflow.`}</Alert>
      )}

      {/* Quick summary line: Start → A → B → Approved */}
      <div className="wf-summary" aria-label="Summary of the approval route">
        <span className="wf-chip wf-chip-start">{triggerLabel || "Request sent"}</span>
        {steps.map((s, i) => (
          <span key={s.uid} className="wf-summary-part">
            <span className="wf-arrow" aria-hidden="true">→</span>
            <span className="wf-chip">{who(s) || s.title || `Step ${i + 1}`}</span>
          </span>
        ))}
        <span className="wf-arrow" aria-hidden="true">→</span>
        <span className="wf-chip wf-chip-end">Approved ✓</span>
      </div>

      {editable && (
        <div className={`wf-status ${dirty ? "wf-status-dirty" : steps.length ? "wf-status-ok" : ""}`} role="status" aria-live="polite">
          <span className="wf-status-dot" aria-hidden="true" />
          {dirty ? "Unsaved changes" : steps.length ? "All saved" : "No steps yet"}
        </div>
      )}

      {editable && steps.length === 0 && (
        <section className="card">
          <h2 className="card-title">Start with a ready-made shape</h2>
          <p className="card-text">Pick one. You can add, remove or reorder steps afterwards.</p>
          <div className="wf-templates">
            {TEMPLATES.map((t) => (
              <button key={t.count} type="button" className="wf-template" onClick={() => useTemplate(t.count)}>
                <span className="wf-template-icon" aria-hidden="true">{t.icon}</span>
                <span className="tile-title">{t.title}</span>
                <span className="tile-text">{t.text}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <ol className="wf-flow">
        <li className="wf-node wf-node-start">
          <span className="wf-dot" aria-hidden="true">▶</span>
          <div className="wf-start">
            {editable ? (
              <>
                <SelectField
                  label="What starts this workflow?"
                  options={triggerOptions}
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value)}
                  placeholder="Nothing yet: it will not start by itself"
                />
                <p className="card-text wf-start-note">
                  {trigger
                    ? "Only one published workflow can use each event. Publishing this one replaces the old version of this same workflow."
                    : "Without a start event, no request will ever enter this workflow."}
                </p>
              </>
            ) : (
              <>
                <strong>{triggerLabel || (trigger ? trigger : "Nothing starts this automatically")}</strong>
                <p className="card-text">
                  {workflowName ? `Every “${workflowName}” starts here.` : "Every request starts here."}
                </p>
              </>
            )}
          </div>
        </li>

        {steps.map((s, i) => {
          const bad = showProblems && (!s.title.trim() || (s.kind === "role" ? !s.roleId : !s.permissionId));
          return (
            <li key={s.uid} className={`wf-node wf-step ${flash === s.uid ? "wf-flash" : ""} ${bad ? "wf-bad" : ""}`} ref={i === steps.length - 1 ? lastCard : null}>
              <span className="wf-dot wf-dot-num" aria-hidden="true">{i + 1}</span>
              <div className="wf-card">
                {editable ? (
                  <>
                    <div className="wf-card-head">
                      <span className="wf-badge">Step {i + 1} of {steps.length}</span>
                      <span className="wf-who">{who(s) ? `👤 ${who(s)}` : "No approver chosen yet"}</span>
                    </div>
                    <TextField label="What is this step called?" value={s.title} onChange={(e) => patch(s.uid, { title: e.target.value })} hint="For example: Department head approves" />

                    <div className="field">
                      <span className="field-label">Who approves it?</span>
                      <div className="wf-seg" role="group" aria-label="Who approves">
                        <button type="button" className={s.kind === "role" ? "on" : ""} aria-pressed={s.kind === "role"} onClick={() => patch(s.uid, { kind: "role" })}>
                          <span aria-hidden="true">👤</span> A role
                        </button>
                        {permOptions.length > 0 && (
                          <button type="button" className={s.kind === "permission" ? "on" : ""} aria-pressed={s.kind === "permission"} onClick={() => patch(s.uid, { kind: "permission" })}>
                            <span aria-hidden="true">🔑</span> Anyone with a permission
                          </button>
                        )}
                      </div>
                    </div>

                    {s.kind === "role" ? (
                      <SelectField label="Role" options={roleOptions} value={s.roleId} onChange={(e) => patch(s.uid, { roleId: e.target.value })} placeholder="Choose a role…" />
                    ) : (
                      <SelectField label="Permission" options={permOptions} value={s.permissionId} onChange={(e) => patch(s.uid, { permissionId: e.target.value })} placeholder="Choose a permission…" />
                    )}

                    <TextField label="Note for the approver (optional)" value={s.note} onChange={(e) => patch(s.uid, { note: e.target.value })} hint="Shown to them with the request." />

                    <div className="wf-tools" role="group" aria-label={`Actions for step ${i + 1}`}>
                      <button type="button" className="wf-tool" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move step ${i + 1} up`}><span aria-hidden="true">↑</span> Move up</button>
                      <button type="button" className="wf-tool" onClick={() => move(i, 1)} disabled={i === steps.length - 1} aria-label={`Move step ${i + 1} down`}><span aria-hidden="true">↓</span> Move down</button>
                      <button type="button" className="wf-tool wf-tool-danger" onClick={() => remove(s.uid)} aria-label={`Remove step ${i + 1}`}><span aria-hidden="true">🗑</span> Remove</button>
                    </div>
                  </>
                ) : (
                  <div>
                    <strong>{s.title}</strong>
                    <p className="card-text">{who(s) ? `Approved by ${who(s)}` : "Approver set"}{s.note ? ` · ${s.note}` : ""}</p>
                  </div>
                )}
              </div>
            </li>
          );
        })}

        {editable && (
          <li className="wf-node wf-add">
            <span className="wf-dot wf-dot-plus" aria-hidden="true">+</span>
            <Button variant="secondary" onClick={add}>Add a step</Button>
          </li>
        )}

        <li className="wf-node wf-node-end">
          <span className="wf-dot wf-dot-end" aria-hidden="true">✓</span>
          <div>
            <strong>Approved</strong>
            <p className="card-text">The request goes ahead.</p>
          </div>
        </li>
      </ol>

      {!editable && steps.length === 0 && <p className="card-text">This version has no steps.</p>}

      {editable && (
        <section className="card wf-actions">
          {showProblems && problems.length > 0 && (
            <Alert kind="error">{problems.join(" ")}</Alert>
          )}
          <Alert kind="error">{error}</Alert>
          <Alert kind="success">{message}</Alert>
          <div className="decision-buttons">
            <Button onClick={save} loading={busy} loadingText="Saving…" disabled={!dirty}>
              Save steps
            </Button>
          </div>
          <ConfirmBox
            button="Save and publish"
            variant="secondary"
            disabled={busy || steps.length === 0}
            explain={
              "Publishing makes this the version everyone follows. New requests use it straight away. Requests already in progress keep going on the old one." +
              (trigger ? "" : " No start event is chosen, so nothing will start this workflow automatically.")
            }
            details={[
              ["Workflow", workflowName || "—"],
              ["Starts when", triggerLabel || "Nothing (not automatic)"],
              ["Steps", String(steps.length)],
              ["Route", steps.map((s) => who(s) || s.title).join(" → ")],
            ]}
            confirm="Yes, publish it"
            saving="Publishing…"
            onConfirm={saveAndPublish}
            onDone={(m) => setMessage(m)}
          />
        </section>
      )}
    </div>
  );
}