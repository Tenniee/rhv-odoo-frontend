// frontend/src/app/(erp)/hr/entitlements/[id]/page.jsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { daysText } from "@/lib/hr";
import { fullName, recordOf, relatedName } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function EntitlementPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useGet(`/hr/leave-entitlements/${id}`);
  const e = recordOf(data) || {};
  const rows = [
    ["Person", e.employee_name || fullName(e.employee) || relatedName(e, "employee")],
    ["Kind of leave", e.leave_type_name || relatedName(e, "leave_type")],
    ["Days allowed", (e.days ?? e.total_days ?? e.entitled_days) != null ? daysText(e.days ?? e.total_days ?? e.entitled_days) : ""],
    ["Year", e.year],
  ].filter(([, v]) => v);
  const employeeId = e.employee_id ?? e.employee?.id;

  return (
    <main className="page page-wide">
      <Link href="/hr/entitlements" className="back-link">
        <span aria-hidden="true">←</span> All leave days given
      </Link>
      <h1 className="page-title">Leave days given</h1>
      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {data && (
        <section className="card">
          <dl className="detail-list">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {employeeId != null && (
            <Link href={`/hr/employees/${employeeId}`} className="btn btn-secondary">
              See their leave days
            </Link>
          )}
        </section>
      )}
    </main>
  );
}