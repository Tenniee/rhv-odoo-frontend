// frontend/src/app/(erp)/finance/reports/[name]/page.jsx
"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { REPORTS } from "@/config/finance";
import ReportView from "@/components/finance/ReportView";

export default function ReportPage() {
  const { name } = useParams();
  const report = REPORTS.find((r) => r.key === name);
  if (!report)
    return (
      <main className="page">
        <Link href="/finance/reports" className="back-link">
          <span aria-hidden="true">←</span> Reports
        </Link>
        <div className="card">
          <h1 className="card-title">We could not find that report</h1>
        </div>
      </main>
    );
  return <ReportView report={report} />;
}