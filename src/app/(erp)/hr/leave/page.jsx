// frontend/src/app/(erp)/hr/leave/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { daysText, leaveOf, leaveStatus } from "@/lib/hr";
import { shortDate } from "@/lib/tasks";

export default function LeaveRequestsPage() {
  return (
    <EntityList
      title="Leave requests"
      intro="Tap a request to see it, or to approve it."
      endpoint="/hr/leave-requests"
      backHref="/hr"
      addHref="/hr/leave/new"
      addLabel="Ask for leave"
      searchPlaceholder="Type a person's name"
      emptyTitle="No leave requests yet"
      emptyText="Press “Ask for leave” to book leave for someone."
      toRow={(raw) => {
        const l = leaveOf(raw);
        return {
          key: l.id,
          href: `/hr/leave/${l.id}`,
          icon: "🌴",
          title: l.employee || l.number,
          subtitle: [l.type, l.start ? shortDate(l.start) : "", daysText(l.days), leaveStatus(l.status).label].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}