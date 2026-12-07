// frontend/src/components/organisation/AssignPerson.jsx
"use client";

import { useState } from "react";
import { fullName } from "@/lib/org";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import ConfirmBox from "@/components/admin/ConfirmBox";
import EmployeePicker from "@/components/organisation/EmployeePicker";

// Used for "Manager" and "Supervisor". Three small steps:
// choose a person -> read it again -> confirm.
export default function AssignPerson({
  title,
  current,
  emptyText,
  changeLabel,
  pickLabel,
  explain,
  onSave,
  excludeId,
  onClear,
  clearLabel = "Remove",
}) {
  const [step, setStep] = useState("view"); // "view" | "pick" | "confirm"
  const [person, setPerson] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setStep("view");
    setPerson(null);
    setError("");
  }

  async function confirm() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await onSave(person);
      reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>

      {step === "view" && (
        <>
          <p className="current-person">{current || emptyText}</p>
          <div>
            <Button variant="secondary" onClick={() => setStep("pick")}>
              {changeLabel}
            </Button>
          </div>
          {onClear && current && (
            <ConfirmBox
              button={clearLabel}
              explain={`This will clear the ${title.toLowerCase()}. ${current} stays on the staff list.`}
              details={[[title, current]]}
              confirm="Yes, remove"
              onConfirm={async () => {
                await onClear();
                return "Removed.";
              }}
            />
          )}
        </>
      )}

      {step === "pick" && (
        <>
          <EmployeePicker label={pickLabel} value={person} onChange={setPerson} excludeId={excludeId} />
          <div className="decision-buttons">
            <Button disabled={!person} onClick={() => setStep("confirm")}>
              Continue
            </Button>
            <Button variant="secondary" onClick={reset}>
              Cancel
            </Button>
          </div>
        </>
      )}

      {step === "confirm" && (
        <div className="review-box-inline">
          <p className="review-line">{explain(fullName(person))}</p>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={confirm} loading={saving} loadingText="Saving…">
              Yes, save this
            </Button>
            <Button variant="secondary" onClick={() => setStep("pick")} disabled={saving}>
              Go back
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}