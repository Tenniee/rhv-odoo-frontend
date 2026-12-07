// frontend/src/app/(erp)/admin/users/new/page.jsx
"use client";

import NewRecord from "@/components/organisation/NewRecord";

const FIELDS = [
  { key: "username", label: "Sign-in name", required: true, hint: "What they type to sign in. For example: ngozi.a" },
  { key: "email", label: "Email address", type: "email" },
  { key: "employee_id", label: "Staff member", type: "select", optionsFrom: "/employees", hint: "Optional. Link this account to a person on the staff list." },
  { key: "password", label: "First password", type: "password", required: true, hint: "At least 12 characters. They should change it after signing in." },
];

export default function NewUserPage() {
  return (
    <NewRecord
      path="/users"
      fields={FIELDS}
      title="Add a user"
      intro="This creates a sign-in account. You can give them roles on the next page."
      backHref="/admin/users"
      detailHref={(id) => `/admin/users/${id}`}
      submitLabel="Create account"
    />
  );
}