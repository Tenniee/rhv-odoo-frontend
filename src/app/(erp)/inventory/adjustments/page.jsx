// frontend/src/app/(erp)/inventory/adjustments/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { docStatus } from "@/lib/docs";

export default function AdjustmentsPage() {
  return (
    <EntityList
      title="Correct stock"
      intro="Use this when stock was lost, damaged or found and the records need to change. A manager approves it first."
      endpoint="/inventory/adjustments?limit=100"
      backHref="/inventory"
      addHref="/inventory/adjustments/new"
      addLabel="Correct stock"
      emptyTitle="No corrections yet"
      emptyText="Press “Correct stock” to add or remove stock with a reason."
      toRow={(a) => ({
        key: a.id,
        href: `/inventory/adjustments/${a.id}`,
        icon: "🛠",
        title: `${a.adjustment_no || "Correction"}: ${a.location_name || "Store"}`,
        subtitle: [docStatus("adjustment", a.status).label, a.reason].filter(Boolean).join(" · "),
      })}
    />
  );
}