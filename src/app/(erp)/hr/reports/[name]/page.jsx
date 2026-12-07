// frontend/src/app/(erp)/hr/reports/[name]/page.jsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { HR_REPORTS } from "@/config/hr";
import ReportView from "@/components/finance/ReportView";

export default function HrReportPage() {
  const { name } = useParams();
  const report = HR_REPORTS.find((r) => r.key === name);
  if (!report)
    return (
      <main className="page">
        <Link href="/hr/reports" className="back-link">
          <span aria-hidden="true">←</span> Reports
        </Link>
        <div className="card">
          <h1 className="card-title">We could not find that report</h1>
        </div>
      </main>
    );
  return <ReportView report={report} base="/hr/reports" />;
}