// frontend/src/app/(erp)/organisation/locations/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";

export default function LocationsPage() {
  return (
    <EntityList
      title="Locations"
      intro="Stores and other places where stock is kept."
      endpoint="/locations"
      searchPlaceholder="Type a location name"
      addHref="/organisation/locations/new"
      addLabel="Add a location"
      emptyTitle="No locations yet"
      emptyText="Press “Add a location” to create the first one."
      toRow={(l) => ({
        key: l.id,
        href: `/organisation/locations/${l.id}`,
        icon: "📍",
        title: l.name,
        subtitle: [l.code, l.is_active === false ? "Switched off" : ""].filter(Boolean).join(" · ") || undefined,
      })}
    />
  );
}