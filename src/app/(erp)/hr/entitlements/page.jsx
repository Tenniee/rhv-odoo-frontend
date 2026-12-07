// frontend/src/app/(erp)/hr/entitlements/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { daysText, entitlementOf } from "@/lib/hr";

export default function EntitlementsPage() {
  return (
    <EntityList
      title="Leave days given"
      intro="How many days of leave each person is allowed."
      endpoint="/hr/leave-entitlements"
      backHref="/hr"
      addHref="/hr/entitlements/new"
      addLabel="Give leave days"
      searchPlaceholder="Type a person's name"
      emptyTitle="Nothing here yet"
      emptyText="Press “Give leave days” to set how many days a person is allowed."
      toRow={(raw) => {
        const e = entitlementOf(raw);
        return {
          key: e.id,
          href: `/hr/entitlements/${e.id}`,
          icon: "🎁",
          title: e.employee || `Entitlement ${e.id}`,
          subtitle: [e.type, e.days != null ? daysText(e.days) : "", e.year].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}