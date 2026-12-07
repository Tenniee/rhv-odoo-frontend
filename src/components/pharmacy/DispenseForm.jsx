// frontend/src/components/pharmacy/DispenseForm.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { recordOf } from "@/lib/org";
import { qtyText } from "@/lib/inventory";
import { useOptions } from "@/lib/useOptions";
import LineEditor, { newLine } from "@/components/inventory/LineEditor";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

const idFor = (options, value) => options.find((o) => String(o.id) === String(value))?.id ?? value;

// Start a dispensing record: who is it for, from which store, and what.
// Step 1 fills the form, step 2 is a review, then it is saved as "prepared".
// Stock only changes later, when the actual quantities are confirmed.
export default function DispenseForm() {
  const router = useRouter();
  const locations = useOptions("/locations");
  const departments = useOptions("/departments");

  const [type, setType] = useState("patient");
  const [patient, setPatient] = useState("");
  const [patientNumber, setPatientNumber] = useState("");
  const [prescription, setPrescription] = useState("");
  const [wardId, setWardId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [lines, setLines] = useState(() => [newLine()]);
  const [step, setStep] = useState("form");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const filled = lines.filter((l) => l.product);
  const wardName = departments.options.find((o) => String(o.id) === String(wardId))?.label;
  const storeName = locations.options.find((o) => String(o.id) === String(locationId))?.label;

  function check(e) {
    e.preventDefault();
    if (type === "patient" && !patient.trim()) return setError("Please type the patient's name.");
    if (type === "ward" && !wardId) return setError("Please choose the ward or department.");
    if (!locationId) return setError("Please choose the store the medicine is coming from.");
    if (filled.length === 0) return setError("Please choose at least one item.");
    const bad = filled.find((l) => !(Number(l.quantity) > 0));
    if (bad) return setError(`Please type how many “${bad.product.name}”. It must be more than zero.`);
    setError("");
    setStep("review");
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const body = {
        issue_type: type,
        location_id: idFor(locations.options, locationId),
        lines: filled.map((l) => ({ product_id: l.product.id, quantity: Number(l.quantity) })),
      };
      if (type === "patient") {
        body.patient_name = patient.trim();
        if (patientNumber.trim()) body.patient_number = patientNumber.trim();
        if (prescription.trim()) body.prescription_reference = prescription.trim();
      } else {
        body.department_id = idFor(departments.options, wardId);
      }
      const res = recordOf(await apiFetch("/pharmacy/issues", { method: "POST", body }));
      const id = res?.id ?? res?.issue_id;
      router.push(id != null ? `/pharmacy/issues/${id}` : "/pharmacy");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <Link href="/pharmacy" className="back-link">
        <span aria-hidden="true">←</span> Pharmacy
      </Link>
      <h1 className="page-title">Dispense</h1>

      {step === "form" ? (
        <form className="card form-stack" onSubmit={check} noValidate>
          <p className="card-text">
            Write down what is being given out. On the next screens you will check it and confirm what was actually handed
            over. Nothing leaves stock until then.
          </p>

          <h2 className="section-title">Who is it for?</h2>
          <div className="tabs" role="radiogroup" aria-label="Who is it for?">
            {[
              ["patient", "💊", "A patient"],
              ["ward", "🏥", "A ward"],
            ].map(([k, icon, label]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={type === k}
                className={`tab ${type === k ? "tab-on" : ""}`}
                onClick={() => setType(k)}
              >
                <span aria-hidden="true">{icon}</span> {label}
              </button>
            ))}
          </div>

          {type === "patient" ? (
            <>
              <TextField label="Patient's name (needed)" value={patient} onChange={(e) => setPatient(e.target.value)} />
              <TextField label="Hospital number" hint="Optional." value={patientNumber} onChange={(e) => setPatientNumber(e.target.value)} />
              <TextField
                label="Prescription reference"
                hint="Optional. Type it as written on the prescription. We only keep it with this record. It is not checked against the EMR."
                value={prescription}
                onChange={(e) => setPrescription(e.target.value)}
              />
            </>
          ) : (
            <SelectField
              label="Which ward or department? (needed)"
              options={departments.options}
              value={wardId}
              onChange={(e) => setWardId(e.target.value)}
            />
          )}

          <SelectField
            label="Which store is the medicine coming from? (needed)"
            options={locations.options}
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
          />

          <h2 className="section-title">Medicines</h2>
          <LineEditor lines={lines} setLines={setLines} showBatch={false} />

          <Alert kind="error">{departments.error || locations.error}</Alert>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button type="submit">Check</Button>
            <Button variant="secondary" onClick={() => router.push("/pharmacy")}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <section className="card review-box">
          <h2 className="card-title">Please check before you save</h2>
          <dl className="detail-list">
            <div>
              <dt>For</dt>
              <dd>{type === "patient" ? `Patient: ${patient.trim()}` : `Ward: ${wardName}`}</dd>
            </div>
            {type === "patient" && patientNumber.trim() && (
              <div>
                <dt>Hospital number</dt>
                <dd>{patientNumber.trim()}</dd>
              </div>
            )}
            {type === "patient" && prescription.trim() && (
              <div>
                <dt>Prescription reference</dt>
                <dd>{prescription.trim()}</dd>
              </div>
            )}
            <div>
              <dt>From store</dt>
              <dd>{storeName}</dd>
            </div>
          </dl>
          <ul className="review-lines">
            {filled.map((l) => (
              <li key={l.key}>
                <span className="result-label">{l.product.name}</span>
                <span className="stock-qty">{qtyText(Number(l.quantity), l.product.unit)}</span>
              </li>
            ))}
          </ul>
          <p className="card-text">This saves the record only. You will confirm what was actually dispensed on the next screen.</p>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={save} loading={saving} loadingText="Saving…">
              Yes, save it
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