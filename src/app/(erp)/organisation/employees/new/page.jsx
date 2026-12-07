// frontend/src/app/(erp)/organisation/employees/new/page.jsx
"use client";

import NewRecord from "@/components/organisation/NewRecord";
import { EMPLOYEE_FIELDS } from "@/config/organisation";

export default function NewEmployeePage() {
  return (
    <NewRecord
      path="/employees"
      fields={EMPLOYEE_FIELDS}
      title="Add an employee"
      intro="This creates a staff record only. It does not let the person sign in. Sign-in accounts are set up separately by an administrator."
      backHref="/organisation/employees"
      detailHref={(id) => `/organisation/employees/${id}`}
      submitLabel="Save employee"
    />
  );
}