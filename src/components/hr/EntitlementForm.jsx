// frontend/src/components/hr/EntitlementForm.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { daysText } from "@/lib/hr";
import { recordOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import EmployeePicker from "@/components/organisation/EmployeePicker";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

// Give someone leave days for a year, based on a leave policy (e.g. Annual leave).
export default function EntitlementForm() {
  const router = useRouter();
  const policies = useGet("/hr/leave-policies");
  const list = policies.data?.items ?? [];
  const year = new Date().getFullYear();

  const [employee, setEmployee] = useState(null);
  const [policyId, setPolicyId] = useState("");
  const [entYear, setEntYear] = useState(String(year));
  const [starts, setStarts] = useState(`${year}-01-01`);
  const [ends, setEnds] = useState(`${year}-12-31`);
  const [amount, setAmount] = useState("");
  const [step, setStep] = useState("form");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const policy = list.find((p) => String(p.id) === String(policyId));
  const given = amount === "" ? Number(policy?.entitlement_amount ?? 0) : Number(amount);

  function pick(e) {
    setPolicyId(e.target.value);
    setAmount("");
  }

  function check(e) {
    e.preventDefault();
    if (!employee) return setError("Please choose the person.");
    if (!policyId) return setError("Please choose the kind of leave.");
    if (!entYear || Number.isNaN(Number(entYear))) return setError("Please type the year, for example 2026.");
    if (!starts || !ends || ends < starts) return setError("The last day cannot be before the first day.");
    if (Number.isNaN(given) || given < 0) return setError("Please type how many days to give.");
    setError("");
    setStep("review");
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const res = recordOf(
        await apiFetch("/hr/leave-entitlements", {
          method: "POST",
          body: { employee_id: employee.id, policy_id: policyId, entitlement_year: Number(entYear), starts_on: starts, ends_on: ends, granted_amount: given },
        }),
      );
      router.push(res?.id ? `/hr/entitlements/${res.id}` : "/hr/entitlements");
    } catch (err) {
      setError(err.message);
      setSaving(false);
      setStep("form");
    }
  }

  const who = employee ? [employee.first_name, employee.last_name].filter(Boolean).join(" ") || employee.label || employee.name : "";

  return (
    <main className="page">
      <Link href="/hr/entitlements" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">Give leave days</h1>
      {step === "form" ? (
        <form className="card form-stack" onSubmit={check} noValidate>
          <EmployeePicker label="Who is it for?" value={employee} onChange={setEmployee} />
          <SelectField label="What kind of leave?" options={list.map((p) => ({ id: p.id, label: p.name }))} value={policyId} onChange={pick} />
          {policy && <p className="card-text">The usual amount for this is {daysText(policy.entitlement_amount, policy.unit)}.</p>}
          <TextField label="Year" type="number" inputMode="numeric" value={entYear} onChange={(e) => setEntYear(e.target.value)} />
          <TextField label="First day it can be used" type="date" value={starts} onChange={(e) => setStarts(e.target.value)} />
          <TextField label="Last day it can be used" type="date" value={ends} onChange={(e) => setEnds(e.target.value)} />
          <TextField label="How many days to give" type="number" inputMode="decimal" value={amount === "" ? String(policy?.entitlement_amount ?? "") : amount} onChange={(e) => setAmount(e.target.value)} />
          <Alert kind="error">{policies.error}</Alert>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button type="submit">Check</Button>
            <Button variant="secondary" onClick={() => router.push("/hr/entitlements")}>Cancel</Button>
          </div>
        </form>
      ) : (
        <section className="card review-box">
          <h2 className="card-title">Please check before you save</h2>
          <ul className="review-lines">
            <li><span className="result-label">Who</span><span className="result-type">{who}</span></li>
            <li><span className="result-label">Leave</span><span className="result-type">{policy?.name} {entYear}</span></li>
            <li><span className="result-label">Can be used</span><span className="result-type">{starts} to {ends}</span></li>
            <li><span className="result-label">Days given</span><span className="stock-qty">{daysText(given, policy?.unit)}</span></li>
          </ul>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={save} loading={saving} loadingText="Saving…">Yes, give the days</Button>
            <Button variant="secondary" onClick={() => setStep("form")} disabled={saving}>Go back and change</Button>
          </div>
        </section>
      )}
    </main>
  );
}