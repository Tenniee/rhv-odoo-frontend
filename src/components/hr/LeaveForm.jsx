// frontend/src/components/hr/LeaveForm.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { balanceOf, daysBetween, daysText } from "@/lib/hr";
import { useIdempotencyKey } from "@/lib/idempotency";
import { itemsOf, recordOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import EmployeePicker from "@/components/organisation/EmployeePicker";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

// Ask for leave on someone's behalf: who, which leave balance, which dates.
// Shows the days and what is left, then a check step before sending.
export default function LeaveForm() {
  const router = useRouter();
  const keyFor = useIdempotencyKey();

  const [employee, setEmployee] = useState(null);
  const [entId, setEntId] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [amount, setAmount] = useState("");
  const [step, setStep] = useState("form");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const balances = useGet(employee ? `/hr/leave-balances/${employee.id}` : null);
  const list = itemsOf(balances.data?.balances ?? []).map(balanceOf);
  const mine = list.find((b) => String(b.entitlementId) === String(entId));
  const counted = daysBetween(start, end);
  const days = amount !== "" ? Number(amount) : counted;
  const tooMany = mine?.remaining != null && days != null && days > mine.remaining;
  const outside = mine && start && end && ((mine.startsOn && start < mine.startsOn) || (mine.endsOn && end > mine.endsOn));

  function onEmployee(e) {
    setEmployee(e);
    setEntId("");
  }

  function check(e) {
    e.preventDefault();
    if (!employee) return setError("Please choose who the leave is for.");
    if (!entId) return setError("Please choose which leave to use.");
    if (!start || !end) return setError("Please choose the first and last day of the leave.");
    if (counted == null) return setError("The last day cannot be before the first day.");
    if (!days || Number.isNaN(days) || days <= 0) return setError("The number of days must be more than 0.");
    if (outside) return setError(`These dates must fall inside this leave's dates (${mine.startsOn} to ${mine.endsOn}).`);
    setError("");
    setStep("review");
  }

  async function send() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const body = { entitlement_id: entId, requested_amount: days, periods: [{ starts_on: start, ends_on: end, amount: days }] };
      const res = recordOf(await apiFetch("/hr/leave-requests", { method: "POST", body, headers: { "Idempotency-Key": keyFor(`leave:${entId}:${start}:${end}:${days}`) } }));
      router.push(res?.id ? `/hr/leave/${res.id}` : "/hr/leave");
    } catch (err) {
      setError(err.message);
      setSaving(false);
      setStep("form");
    }
  }

  return (
    <main className="page">
      <Link href="/hr/leave" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">Ask for leave</h1>

      {step === "form" ? (
        <form className="card form-stack" onSubmit={check} noValidate>
          <EmployeePicker label="Who is the leave for?" value={employee} onChange={onEmployee} />
          {employee && list.length === 0 && !balances.loading && (
            <div className="next-step next-step-red">This person has no leave days yet. Give them some first under "Leave days".</div>
          )}
          <SelectField
            label="Which leave should it come from?"
            options={list.map((b) => ({ id: b.entitlementId, label: `${b.label} — ${daysText(b.remaining, b.unit)} left` }))}
            value={entId}
            onChange={(e) => setEntId(e.target.value)}
            disabled={!employee}
          />
          <TextField label="First day" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
          <TextField label="Last day" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
          {counted != null && (
            <TextField
              label="Number of days to take off"
              hint={`The dates cover ${daysText(counted, mine?.unit)}, counting every day. Change this if weekends should not count.`}
              type="number"
              inputMode="decimal"
              value={amount === "" ? String(counted) : amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          )}
          {days != null && mine?.remaining != null && (
            <div className={`next-step${tooMany ? " next-step-red" : ""}`}>
              That is <strong>{daysText(days, mine.unit)}</strong>. {employee ? "They have" : "You have"} <strong>{daysText(mine.remaining, mine.unit)}</strong> left.
              {tooMany && " That is more than what is left, so it cannot be approved."}
            </div>
          )}
          <Alert kind="error">{balances.error}</Alert>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button type="submit">Check</Button>
            <Button variant="secondary" onClick={() => router.push("/hr/leave")}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <section className="card review-box">
          <h2 className="card-title">Please check before you send</h2>
          <ul className="review-lines">
            <li><span className="result-label">Who</span><span className="result-type">{[employee.first_name, employee.last_name].filter(Boolean).join(" ") || employee.label || employee.name}</span></li>
            <li><span className="result-label">Leave</span><span className="result-type">{mine?.label}</span></li>
            <li><span className="result-label">From</span><span className="result-type">{start}</span></li>
            <li><span className="result-label">To</span><span className="result-type">{end}</span></li>
            <li><span className="result-label">Days</span><span className="stock-qty">{daysText(days, mine?.unit)}</span></li>
          </ul>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={send} loading={saving} loadingText="Sending…">Yes, send for approval</Button>
            <Button variant="secondary" onClick={() => setStep("form")} disabled={saving}>Go back and change</Button>
          </div>
        </section>
      )}
    </main>
  );
}