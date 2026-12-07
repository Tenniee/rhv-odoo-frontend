// frontend/src/app/(erp)/hr/employees/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { departmentName, fullName } from "@/lib/org";

export default function HrEmployeesPage() {
  return (
    <EntityList
      title="Employees"
      intro="Search for a person, or tap one to see their profile and leave days."
      endpoint="/hr/employees"
      backHref="/hr"
      searchPlaceholder="Type a name or staff number"
      emptyTitle="No employees found"
      emptyText="Try a different name."
      toRow={(e) => ({
        key: e.id,
        href: `/hr/employees/${e.id}`,
        icon: "👤",
        title: fullName(e),
        subtitle: [e.job_title, departmentName(e), e.employee_number ? `No. ${e.employee_number}` : ""].filter(Boolean).join(" · ") || undefined,
      })}
    />
  );
}