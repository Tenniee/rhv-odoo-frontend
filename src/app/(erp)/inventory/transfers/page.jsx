// frontend/src/app/(erp)/inventory/transfers/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { docStatus } from "@/lib/docs";

export default function TransfersPage() {
  return (
    <EntityList
      title="Moving stock between stores"
      intro="Tap one to see where it is up to. A transfer is finished when the other store receives it."
      endpoint="/inventory/transfers?limit=100"
      backHref="/inventory"
      addHref="/inventory/transfers/new"
      addLabel="Move stock"
      emptyTitle="Nothing moved yet"
      emptyText="Press “Move stock” to send items from one store to another."
      toRow={(t) => ({
        key: t.id,
        href: `/inventory/transfers/${t.id}`,
        icon: "🚚",
        title: `${t.transfer_no || "Transfer"}: ${t.source_name || "?"} → ${t.destination_name || "?"}`,
        subtitle: [docStatus("transfer", t.status).label, t.line_count != null ? `${t.line_count} item${Number(t.line_count) === 1 ? "" : "s"}` : ""]
          .filter(Boolean)
          .join(" · "),
      })}
    />
  );
}