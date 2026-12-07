// frontend/src/app/(erp)/admin/roles/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { roleOf } from "@/lib/admin";

export default function RolesPage() {
  return (
    <EntityList
      title="Roles and access"
      intro="A role is a set of things a person is allowed to do."
      endpoint="/roles"
      backHref="/admin"
      addHref="/admin/roles/new"
      addLabel="Add a role"
      emptyTitle="No roles yet"
      emptyText="Press “Add a role” to create one."
      toRow={(raw) => {
        const r = roleOf(raw);
        return { key: r.id, href: `/admin/roles/${r.id}`, icon: "🛡", title: r.name, subtitle: r.description || undefined };
      }}
    />
  );
}