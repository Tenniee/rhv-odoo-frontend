// frontend/src/app/(erp)/procurement/requests/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { purchaseRequestOf, purchaseRequestStatus } from "@/lib/procurement";

export default function PurchaseRequestsPage() {
  return (
    <EntityList
      title="Purchase requests"
      intro="Things we want to buy. Tap one to see where it is up to."
      endpoint="/procurement/requests"
      backHref="/procurement"
      addHref="/procurement/requests/new"
      addLabel="New purchase request"
      searchPlaceholder="Type a request number"
      emptyTitle="No purchase requests yet"
      emptyText="Press “New purchase request” to ask to buy something."
      toRow={(raw) => {
        const r = purchaseRequestOf(raw);
        const status = purchaseRequestStatus(r.status);
        return {
          key: r.id,
          href: `/procurement/requests/${r.id}`,
          icon: "📝",
          title: r.number,
          subtitle: [r.department, status.label, `${r.lineCount} item${r.lineCount === 1 ? "" : "s"}`].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}