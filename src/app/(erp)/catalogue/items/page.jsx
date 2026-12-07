// frontend/src/app/(erp)/catalogue/items/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { relatedName } from "@/lib/org";

export default function ItemsPage() {
  return (
    <EntityList
      title="Items"
      intro="Search for an item, or tap one to see its details."
      endpoint="/products"
      backHref="/catalogue"
      addHref="/catalogue/items/new"
      addLabel="Add an item"
      searchPlaceholder="Type the name or code of an item"
      emptyTitle="No items yet"
      emptyText="Press “Add an item” to create the first one."
      toRow={(p) => ({
        key: p.id,
        href: `/catalogue/items/${p.id}`,
        icon: "🧴",
        title: p.name,
        subtitle:
          [p.sku, p.category_name || relatedName(p, "category"), p.unit_code ? `Counted in ${p.unit_code}` : ""].filter(Boolean).join(" · ") || undefined,
      })}
    />
  );
}