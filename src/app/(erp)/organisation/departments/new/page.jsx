// frontend/src/app/(erp)/organisation/departments/new/page.jsx
"use client";

import NewRecord from "@/components/organisation/NewRecord";
import { DEPARTMENT_FIELDS } from "@/config/organisation";
import { codeFromName } from "@/lib/admin";

export default function NewDepartmentPage() {
  return (
    <NewRecord
      path="/departments"
      fields={DEPARTMENT_FIELDS}
      title="Add a department"
      intro="Type the name. You can choose the manager on the next page."
      backHref="/organisation/departments"
      detailHref={(id) => `/organisation/departments/${id}`}
      submitLabel="Save department"
      transform={(p) => ({ name: p.name, code: codeFromName(p.name).toUpperCase() })}
    />
  );
}