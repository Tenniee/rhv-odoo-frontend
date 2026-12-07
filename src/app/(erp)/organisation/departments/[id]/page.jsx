// frontend/src/app/(erp)/organisation/departments/[id]/page.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { fullName, itemsOf } from "@/lib/org";
import { DEPARTMENT_FIELDS } from "@/config/organisation";
import EditableRecord from "@/components/organisation/EditableRecord";
import ActiveSwitch from "@/components/organisation/ActiveSwitch";
import AssignPerson from "@/components/organisation/AssignPerson";
import Alert from "@/components/ui/Alert";

// Manager section + the people who work in this department.
function DepartmentExtras({ record, reload }) {
  const id = record.id;
  const [people, setPeople] = useState(null);
  const [error, setError] = useState("");
  const [manager, setManager] = useState(record.default_manager_employee_id ? "Loading…" : "");

  useEffect(() => {
    apiFetch(`/departments/${id}/employees?limit=100`)
      .then((d) => setPeople(itemsOf(d)))
      .catch((err) => setError(err.message));
  }, [id]);

  // The department only holds the manager's id, so look the name up.
  useEffect(() => {
    const mid = record.default_manager_employee_id;
    if (!mid) return setManager("");
    apiFetch(`/employees/${mid}`)
      .then((e) => setManager(fullName(e) || "Chosen"))
      .catch(() => setManager("A manager has been chosen"));
  }, [record.default_manager_employee_id]);

  return (
    <>
      <AssignPerson
        title="Manager"
        current={manager}
        emptyText="No manager has been chosen yet."
        changeLabel={manager ? "Change the manager" : "Choose a manager"}
        pickLabel="Type the manager’s name"
        explain={(name) => `You are about to make ${name} the manager of ${record.name}.`}
        onSave={async (person) => {
          await apiFetch(`/departments/${id}/manager`, { method: "PUT", body: { manager_employee_id: person.id } });
          await reload();
        }}
      />

      <section className="card">
        <h2 className="card-title">People in this department</h2>
        <Alert kind="error">{error}</Alert>
        {people === null && !error && <p className="card-text">Loading…</p>}
        {people && people.length === 0 && <p className="card-text">Nobody has been added to this department yet.</p>}
        {people && people.length > 0 && (
          <div className="result-list">
            {people.map((p) => (
              <Link key={p.id} href={`/organisation/employees/${p.id}`} className="result-card">
                <span className="result-icon" aria-hidden="true">
                  👤
                </span>
                <span className="result-text">
                  <span className="result-label">{fullName(p)}</span>
                  <span className="result-type">{[p.employee_no ? `No. ${p.employee_no}` : "", p.is_active === false ? "Switched off" : ""].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="result-open" aria-hidden="true">
                  Open →
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <ActiveSwitch path={`/departments/${id}`} active={record.is_active} name={record.name} noun="department" onDone={reload} />
    </>
  );
}

export default function DepartmentPage() {
  const { id } = useParams();
  return (
    <EditableRecord
      path={`/departments/${id}`}
      fields={DEPARTMENT_FIELDS}
      nameOf={(r) => r.name}
      backHref="/organisation/departments"
      backLabel="All departments"
      facts={(r) => [["Short code", r.code], ["Status", r.is_active === false ? "Switched off" : "In use"]]}
      extra={(record, reload) => <DepartmentExtras record={record} reload={reload} />}
    />
  );
}