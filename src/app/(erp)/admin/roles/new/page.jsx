// frontend/src/app/(erp)/admin/roles/new/page.jsx
"use client";

import NewRecord from "@/components/organisation/NewRecord";

const FIELDS = [
  { key: "name", label: "Role name", required: true, hint: "For example: Store Keeper" },
  { key: "description", label: "What is this role for?", type: "textarea" },
];

export default function NewRolePage() {
  return (
    <NewRecord
      path="/roles"
      fields={FIELDS}
      title="Add a role"
      intro="Give the role a name. You choose what it can do on the next page."
      backHref="/admin/roles"
      detailHref={(id) => `/admin/roles/${id}`}
      submitLabel="Create role"
    />
  );
}