// frontend/src/components/pharmacy/ReturnForm.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { recordOf } from "@/lib/org";
import { useOptions } from "@/lib/useOptions";
import LineEditor, { newLine } from "@/components/inventory/LineEditor";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextArea from "@/components/ui/TextArea";

const idFor = (options, value) => options.find((o) => String(o.id) === String(value))?.id ?? value;

// Record medicine that has come back. It is checked and confirmed afterwards.
export default function ReturnForm() {
  const router = useRouter();
  const locations = useOptions("/locations");
  const issues = useOptions("/pharmacy/issues");

  const [issueId, setIssueId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [reason, setReason] = useState("");
  const [lines, setLines] = useState(() => [newLine()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    if (!locationId) return setError("Please choose the store the medicine is coming back to.");
    const filled = lines.filter((l) => l.product);
    if (filled.length === 0) return setError("Please choose at least one item.");
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) return setError(`Please type how many “${bad.product.name}” came back. It must be more than zero.`);

    setSaving(true);
    setError("");
    try {
      const body = {
        location_id: idFor(locations.options, locationId),
        lines: filled.map((l) => ({ product_id: l.product.id, quantity: Number(l.quantity) })),
      };
      if (issueId) body.issue_id = idFor(issues.options, issueId);
      if (reason.trim()) body.reason = reason.trim();
      const res = recordOf(await apiFetch("/pharmacy/returns", { method: "POST", body }));
      const id = res?.id ?? res?.return_id;
      router.push(id != null ? `/pharmacy/returns/${id}` : "/pharmacy/returns");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href="/pharmacy/returns" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">Record a return</h1>
      <form className="card form-stack" onSubmit={submit} noValidate>
        <p className="card-text">
          Write down what has come back. On the next screen you will check it and say what happens to each item. Nothing changes in stock until then.
        </p>
        <SelectField
          label="Which store is it coming back to? (needed)"
          options={locations.options}
          value={locationId}
          onChange={(e) => setLocationId(e.target.value)}
          disabled={saving}
        />
        <SelectField
          label="Which dispensing was it from?"
          hint="Optional. Choose it if you know."
          options={issues.options}
          value={issueId}
          onChange={(e) => setIssueId(e.target.value)}
          disabled={saving}
        />
        <TextArea label="Why is it coming back?" hint="Optional." value={reason} onChange={(e) => setReason(e.target.value)} disabled={saving} />

        <h2 className="section-title">What came back?</h2>
        <LineEditor lines={lines} setLines={setLines} showBatch={false} disabled={saving} />

        <Alert kind="error">{locations.error}</Alert>
        <Alert kind="error">{error}</Alert>
        <div className="decision-buttons">
          <Button type="submit" loading={saving} loadingText="Saving…">
            Save and check
          </Button>
          <Button variant="secondary" onClick={() => router.push("/pharmacy/returns")} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </main>
  );
}