// frontend/src/app/(erp)/pharmacy/issues/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { issueOf, issueStatus } from "@/lib/pharmacy";

export default function PreviousDispensingPage() {
  return (
    <EntityList
      title="Previous dispensing"
      intro="Everything given out by the pharmacy. Tap one to check it."
      endpoint="/pharmacy/issues"
      backHref="/pharmacy"
      addHref="/pharmacy/dispense"
      addLabel="Dispense"
      searchPlaceholder="Type a patient name or number"
      emptyTitle="Nothing dispensed yet"
      emptyText="Press “Dispense” to give medicine to a patient or a ward."
      toRow={(raw) => {
        const i = issueOf(raw);
        const st = issueStatus(i.status);
        return {
          key: i.id,
          href: `/pharmacy/issues/${i.id}`,
          icon: i.type === "ward" ? "🏥" : "💊",
          title: i.patient || i.ward || i.number,
          subtitle: [i.number, st.label].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}