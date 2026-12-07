// frontend/src/components/hr/AdjustForm.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { balanceOf, daysText } from "@/lib/hr";
import { fullName, itemsOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import { useIdempotencyKey } from "@/lib/idempotency";
import EmployeePicker from "@/components/organisation/EmployeePicker";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

// Correct someone's leave balance. Add days with a plain number, take days
// off with a minus. A reason is needed, and it is checked before saving.
export default function AdjustForm() {
  const router = useRouter();
  const preset = useSearchParams().get("employee");
  const keyFor = useIdempotencyKey();
  const presetPerson = useGet(preset ? `/hr/employees/${preset}` : null);

  const [picked, setPicked] = useState(null);
  const employee = picked ?? (presetPerson.data ? { ...(presetPerson.data.employee ?? presetPerson.data), id: preset } : null);
  const [entId, setEntId] = useState("");
  const [days, setDays] = useState("");
  const [reason, setReason] = useState("");
  const [step, setStep] = useState("form");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const balances = useGet(employee ? `/hr/leave-balances/${employee.id}` : null);
  const mine = itemsOf(balances.data?.balances ?? balances.data ?? []).map(balanceOf).find((b) => String(b.entitlementId) === String(entId));
  const options = itemsOf(balances.data?.balances ?? []).map(balanceOf).map((b) => ({ id: b.entitlementId, label: `${b.label} — ${daysText(b.remaining, b.unit)} left` }));
  const change = Number(days);
  const typeName = mine?.label;

  function check(e) {
    e.preventDefault();
    if (!employee) return setError("Please choose the person.");
    if (!entId) return setError("Please choose which leave to correct.");
    if (!days || Number.isNaN(change) || change === 0) return setError("Please type the number of days to add (or a minus number to take off).");
    if (!reason.trim()) return setError("Please write why the balance is being corrected.");
    setError("");
    setStep("review");
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch("/hr/leave-adjustments", {
        method: "POST",
        body: {
          entitlement_id: entId,
          amount: change,
          reason: reason.trim(),
        },
        headers: { "Idempotency-Key": keyFor(`adjust:${entId}:${change}:${reason.trim()}`) },
      });
      router.push(`/hr/employees/${employee.id}`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href={employee ? `/hr/employees/${employee.id}` : "/hr/employees"} className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">Correct leave days</h1>

      {step === "form" ? (
        <form className="card form-stack" onSubmit={check} noValidate>
          <p className="card-text">Use this only to fix a mistake in someone's leave days. Everything is recorded with your reason.</p>
          {preset && !picked && employee ? (
            <p className="current-person">
              For: <strong>{fullName(employee)}</strong>
            </p>
          ) : (
            <EmployeePicker label="Who is it for?" value={picked} onChange={setPicked} />
          )}
          <SelectField label="Which leave is it?" options={options} value={entId} onChange={(e) => setEntId(e.target.value)} disabled={!employee} />
          {mine?.remaining != null && (
            <p className="card-text">
              Left now: <strong>{daysText(mine.remaining, mine.unit)}</strong>
            </p>
          )}
          <TextField label="Days to add" hint="Type a minus number, for example -2, to take days off." type="number" inputMode="decimal" value={days} onChange={(e) => setDays(e.target.value)} />
          <TextArea label="Why is it being corrected? (needed)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <Alert kind="error">{balances.error}</Alert>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button type="submit">Check</Button>
            <Button variant="secondary" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <section className="card review-box">
          <h2 className="card-title">Please check before you save</h2>
          <ul className="review-lines">
            <li>
              <span className="result-label">{fullName(employee)}</span>
              <span className="result-type">{typeName}</span>
            </li>
            <li>
              <span className="result-label">Change</span>
              <span className="stock-qty">
                {change > 0 ? "+" : ""}
                {daysText(change, mine?.unit)}
              </span>
            </li>
            {mine?.remaining != null && (
              <li>
                <span className="result-label">Days left after</span>
                <span className="stock-qty">{daysText(mine.remaining + change, mine.unit)}</span>
              </li>
            )}
            <li>
              <span className="result-label">Reason</span>
              <span className="result-type">{reason.trim()}</span>
            </li>
          </ul>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={save} loading={saving} loadingText="Saving…">
              Yes, correct it
            </Button>
            <Button variant="secondary" onClick={() => setStep("form")} disabled={saving}>
              Go back and change
            </Button>
          </div>
        </section>
      )}
    </main>
  );
}