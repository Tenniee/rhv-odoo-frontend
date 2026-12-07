// frontend/src/app/(erp)/admin/workflows/new/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { codeFromName } from "@/lib/admin";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

export default function NewWorkflowPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const code = codeFromName(name);

  async function create(e) {
    e.preventDefault();
    if (!code) return setError("Please give the workflow a name.");
    setSaving(true);
    setError("");
    try {
      // The backend now creates the workflow AND its first draft in one call,
      // so there is no second request to make a draft any more.
      const res = await apiFetch("/admin/workflows", { method: "POST", body: { code, name: name.trim() } });
      const wf = res?.workflow ?? res;
      router.push(wf?.id ? `/admin/workflows/${wf.id}` : "/admin/workflows");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href="/admin/workflows" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">New workflow</h1>
      <form className="card form-stack" onSubmit={create}>
        <p className="card-text">
          Name the approval route. On the next screen you will choose what starts it and build its steps. Nothing changes for anyone until you publish.
        </p>
        <TextField label="Workflow name" value={name} onChange={(e) => setName(e.target.value)} hint="For example: Purchase request approval" required autoFocus />
        <div className={`wf-code-preview ${code ? "on" : ""}`} aria-live="polite">
          <span className="wf-code-label">System code</span>
          <code>{code || "appears as you type"}</code>
        </div>
        <Alert kind="error">{error}</Alert>
        <div className="decision-buttons">
          <Button type="submit" loading={saving} loadingText="Creating…" arrow>
            Create and build
          </Button>
          <Button variant="secondary" onClick={() => router.push("/admin/workflows")} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </main>
  );
}