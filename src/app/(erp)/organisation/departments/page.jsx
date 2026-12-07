// frontend/src/app/(erp)/organisation/departments/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";

export default function DepartmentsPage() {
  return (
    <EntityList
      title="Departments"
      intro="Tap a department to see its details and people."
      endpoint="/departments"
      addHref="/organisation/departments/new"
      addLabel="Add a department"
      searchPlaceholder="Type a department name"
      emptyTitle="No departments yet"
      emptyText="Press “Add a department” to create the first one."
      toRow={(d) => ({
        key: d.id,
        href: `/organisation/departments/${d.id}`,
        icon: "🏢",
        title: d.name,
        subtitle: [d.code, d.manager_name ? `Manager: ${d.manager_name}` : "", d.is_active === false ? "Switched off" : ""].filter(Boolean).join(" · ") || undefined,
      })}
    />
  );
}