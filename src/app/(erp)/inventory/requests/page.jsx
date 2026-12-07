// frontend/src/app/(erp)/inventory/requests/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { requestStatus } from "@/lib/requests";
import { stockRequestOf } from "@/lib/stockRequests";

export default function SupplyRequestsPage() {
  return (
    <EntityList
      title="Request supplies"
      intro="Your supply requests. Tap one to see where it is up to."
      endpoint="/stock-requests?limit=100"
      backHref="/inventory"
      addHref="/inventory/requests/new"
      addLabel="Request supplies"
      emptyTitle="No requests yet"
      emptyText="Press “Request supplies” to ask the Store for what you need."
      toRow={(raw) => {
        const base = raw?.request ?? raw ?? {};
        const r = stockRequestOf(raw);
        const status = requestStatus(r.status, r.remainingCount);
        return {
          key: r.id,
          href: `/inventory/requests/${r.id}`,
          icon: "📦",
          title: r.number,
          subtitle: [base.department_name, base.requester_name, status.label, base.line_count != null ? `${base.line_count} item${Number(base.line_count) === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}