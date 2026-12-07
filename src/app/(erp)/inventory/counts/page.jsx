// frontend/src/app/(erp)/inventory/counts/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { docStatus } from "@/lib/docs";

export default function CountsPage() {
  return (
    <EntityList
      title="Stock counts"
      intro="Count what is really on the shelves and compare it with the records."
      endpoint="/inventory/counts?limit=100"
      backHref="/inventory"
      addHref="/inventory/counts/new"
      addLabel="Start a count"
      emptyTitle="No counts yet"
      emptyText="Press “Start a count” to count the items in a store."
      toRow={(c) => ({
        key: c.id,
        href: `/inventory/counts/${c.id}`,
        icon: "🧮",
        title: `${c.count_no || "Count"}: ${c.location_name || "Store"}`,
        subtitle: [docStatus("count", c.status).label, c.line_count != null ? `${c.line_count} item${Number(c.line_count) === 1 ? "" : "s"}` : ""]
          .filter(Boolean)
          .join(" · "),
      })}
    />
  );
}