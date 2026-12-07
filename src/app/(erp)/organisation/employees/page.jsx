// frontend/src/app/(erp)/organisation/employees/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { departmentName, fullName } from "@/lib/org";

export default function EmployeesPage() {
  return (
    <EntityList
      title="Employees"
      intro="Search for a person, or tap one to see their profile."
      endpoint="/employees"
      addHref="/organisation/employees/new"
      addLabel="Add an employee"
      extraHref="/organisation/employees/import"
      extraLabel="Add many from a file"
      searchPlaceholder="Type an employee’s name or staff number"
      emptyTitle="No employees yet"
      emptyText="Press “Add an employee” to create the first record."
      toRow={(e) => ({
        key: e.id,
        href: `/organisation/employees/${e.id}`,
        icon: "👤",
        title: fullName(e),
        subtitle:
          [e.employee_no ? `No. ${e.employee_no}` : "", departmentName(e), e.is_active === false ? "Switched off" : ""]
            .filter(Boolean)
            .join(" · ") || undefined,
      })}
    />
  );
}