// frontend/src/app/(erp)/catalogue/suppliers/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";

export default function SuppliersPage() {
  return (
    <EntityList
      title="Suppliers"
      intro="Search for a supplier, or tap one to see their details."
      endpoint="/suppliers"
      backHref="/catalogue"
      addHref="/catalogue/suppliers/new"
      addLabel="Add a supplier"
      searchPlaceholder="Type a supplier’s name"
      emptyTitle="No suppliers yet"
      emptyText="Press “Add a supplier” to create the first one."
      toRow={(s) => ({
        key: s.id,
        href: `/catalogue/suppliers/${s.id}`,
        icon: "🚚",
        title: s.name,
        subtitle: [s.code, s.phone, s.email, s.is_active === false ? "Switched off" : ""].filter(Boolean).join(" · ") || undefined,
      })}
    />
  );
}