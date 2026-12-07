// frontend/src/app/(erp)/pharmacy/returns/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { returnOf, returnStatus } from "@/lib/pharmacy";

export default function ReturnsPage() {
  return (
    <EntityList
      title="Returns"
      intro="Medicine that has come back to the pharmacy."
      endpoint="/pharmacy/returns"
      backHref="/pharmacy"
      addHref="/pharmacy/returns/new"
      addLabel="Record a return"
      searchPlaceholder="Type a return number"
      emptyTitle="No returns yet"
      emptyText="Press “Record a return” when medicine comes back."
      toRow={(raw) => {
        const r = returnOf(raw);
        return {
          key: r.id,
          href: `/pharmacy/returns/${r.id}`,
          icon: "↩",
          title: r.number,
          subtitle: [r.issueNumber, returnStatus(r.status).label].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}