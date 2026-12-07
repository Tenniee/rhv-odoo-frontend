// frontend/src/app/(erp)/hr/employees/[id]/page.jsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { HR_EMPLOYEE_FIELDS } from "@/config/hr";
import { fullName } from "@/lib/org";
import BalanceList from "@/components/hr/BalanceList";
import EditableRecord from "@/components/organisation/EditableRecord";

export default function HrEmployeePage() {
  const { id } = useParams();
  return (
    <EditableRecord
      path={`/hr/employees/${id}`}
      fields={HR_EMPLOYEE_FIELDS}
      nameOf={fullName}
      backHref="/hr/employees"
      backLabel="All employees"
      extra={(record) => (
        <>
          <BalanceList employeeId={id} name={fullName(record)} />
          <section className="card">
            <h2 className="card-title">Leave actions</h2>
            <div className="decision-buttons">
              <Link href="/hr/leave/new" className="btn btn-primary">
                Ask for leave
              </Link>
              <Link href={`/hr/adjustments/new?employee=${id}`} className="btn btn-secondary">
                Correct leave days
              </Link>
            </div>
          </section>
        </>
      )}
    />
  );
}