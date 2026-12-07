// frontend/src/app/(erp)/admin/workflows/[id]/page.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useGet } from "@/lib/useGet";
import { VERSION_STATUS, versionOf, workflowOf, when } from "@/lib/admin";
import WorkflowBuilder from "@/components/admin/WorkflowBuilder";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function WorkflowPage() {
  const { id } = useParams();
  const meta = useGet(`/admin/workflows/${id}`);
  const triggers = useGet("/admin/workflows/triggers");
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const w = workflowOf(meta.data);
  // versionOf() shapes the common fields; trigger_key is added alongside it.
  const versions = (meta.data?.versions ?? []).map((v) => ({ ...versionOf(v), triggerKey: v.trigger_key ?? null }));
  const draft = versions.find((v) => v.status === "draft");
  const live = versions.find((v) => v.status === "published");
  const triggerLabel = (key) => (triggers.data?.items ?? []).find((t) => t.key === key)?.label || key;

  // Show the draft if there is one, otherwise the live version.
  useEffect(() => {
    if (picked && versions.some((v) => v.id === picked)) return;
    const first = draft || live || versions[0];
    if (first) setPicked(first.id);
  }, [meta.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = versions.find((v) => v.id === picked);

  async function makeDraft() {
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch(`/admin/workflows/${id}/draft`, { method: "POST" });
      await meta.reload();
      if (res?.version_id) setPicked(res.version_id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page page-wide">
      <Link href="/admin/workflows" className="back-link">
        <span aria-hidden="true">←</span> All workflows
      </Link>
      <Alert kind="error">{meta.error}</Alert>

      <header className="wf-head">
        <h1 className="page-title">{w.name || "Workflow"}</h1>
        <div className="wf-meta">
          {w.code && <code className="wf-code">{w.code}</code>}
          <span className={`status status-${live ? "blue" : "plain"}`}>{live ? `Live · version ${live.number}` : "Not live yet"}</span>
          {live && (
            <span className={`status status-${live.triggerKey ? "blue" : "red"}`}>
              {live.triggerKey ? `Starts: ${triggerLabel(live.triggerKey)}` : "No start event set"}
            </span>
          )}
          {draft && <span className="status status-red">Draft in progress</span>}
        </div>
      </header>

      <section className="card">
        <h2 className="card-title">Versions</h2>
        <p className="card-text">A workflow can have many versions. Only one is live. Changes are made on a draft.</p>
        <div className="wf-versions" role="tablist" aria-label="Versions">
          {versions.map((v) => {
            const st = VERSION_STATUS[v.status] || { label: v.status, tone: "plain", text: "" };
            return (
              <button key={v.id} role="tab" aria-selected={picked === v.id} className={`wf-version ${picked === v.id ? "on" : ""}`} onClick={() => setPicked(v.id)}>
                <span className="wf-version-no">Version {v.number}</span>
                <span className={`status status-${st.tone}`}>{st.label}</span>
                {v.publishedAt && <span className="wf-version-date">{when(v.publishedAt)}</span>}
                {v.triggerKey && <span className="wf-version-date">{triggerLabel(v.triggerKey)}</span>}
              </button>
            );
          })}
          {versions.length === 0 && !meta.loading && <p className="card-text">No versions yet.</p>}
        </div>
        <Alert kind="error">{error}</Alert>
        {!draft && !meta.loading && (
          <Button onClick={makeDraft} loading={busy} loadingText="Creating…">
            {live ? "Edit: make a new draft" : "Start building"}
          </Button>
        )}
      </section>

      {shown && (
        <section>
          <h2 className="card-title wf-section">
            {shown.status === "draft" ? `Build version ${shown.number}` : `Version ${shown.number}`}
          </h2>
          {shown.status !== "draft" && <p className="card-text">{(VERSION_STATUS[shown.status] || {}).text} To change it, make a new draft.</p>}
          <WorkflowBuilder
            key={shown.id}
            versionId={shown.id}
            editable={shown.status === "draft"}
            workflowName={w.name}
            triggerKey={shown.triggerKey}
            onChanged={meta.reload}
          />
        </section>
      )}
    </main>
  );
}