// frontend/src/app/(erp)/organisation/employees/[id]/page.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { fullName } from "@/lib/org";
import { EMPLOYEE_FIELDS } from "@/config/organisation";
import EditableRecord from "@/components/organisation/EditableRecord";
import ActiveSwitch from "@/components/organisation/ActiveSwitch";
import AssignPerson from "@/components/organisation/AssignPerson";
import Alert from "@/components/ui/Alert";

// Who this person reports to, plus a reminder about sign-in accounts.
function EmployeeExtras({ record, reload }) {
  const id = record.id;
  const [supervisor, setSupervisor] = useState(undefined); // undefined = loading
  const [error, setError] = useState("");

  const loadSupervisor = useCallback(async () => {
    setError("");
    try {
      const d = await apiFetch(`/employees/${id}/supervisor`);
      setSupervisor(d?.supervisor ?? d ?? null);
    } catch (err) {
      if (err.status === 404) setSupervisor(null); // no supervisor set yet
      else setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    loadSupervisor();
  }, [loadSupervisor]);

  const name = fullName(supervisor);
  const myName = fullName(record);

  return (
    <>
      <Alert kind="error">{error}</Alert>
      <AssignPerson
        title="Supervisor"
        current={supervisor === undefined ? "Loading…" : name}
        emptyText="No supervisor has been chosen yet."
        changeLabel={name ? "Change the supervisor" : "Choose a supervisor"}
        pickLabel="Type the supervisor’s name"
        excludeId={id}
        clearLabel="Remove the supervisor"
        onClear={async () => {
          await apiFetch(`/employees/${id}/supervisor`, { method: "PUT", body: { supervisor_employee_id: null } });
          await loadSupervisor();
        }}
        explain={(person) => `You are about to make ${person} the supervisor of ${myName}.`}
        onSave={async (person) => {
          await apiFetch(`/employees/${id}/supervisor`, { method: "PUT", body: { supervisor_employee_id: person.id } });
          await loadSupervisor();
        }}
      />

      <ActiveSwitch path={`/employees/${id}`} active={record.is_active} name={myName || "This person"} noun="employee record" onDone={reload} />

      <section className="card">
        <h2 className="card-title">Sign-in account</h2>
        <p className="card-text">
          This page is a staff record only. Being listed here does not let {myName || "this person"} sign in.
          An administrator sets up sign-in accounts separately.
        </p>
      </section>
    </>
  );
}

export default function EmployeePage() {
  const { id } = useParams();
  return (
    <EditableRecord
      path={`/employees/${id}`}
      fields={EMPLOYEE_FIELDS}
      nameOf={fullName}
      backHref="/organisation/employees"
      backLabel="All employees"
      facts={(r) => [["Status", r.is_active === false ? "Switched off" : "Working here"]]}
      extra={(record, reload) => <EmployeeExtras record={record} reload={reload} />}
    />
  );
}