// frontend/src/app/(erp)/pharmacy/reports/[name]/page.jsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PHARMACY_REPORTS } from "@/config/pharmacy";
import ReportView from "@/components/finance/ReportView";

export default function PharmacyReportPage() {
  const { name } = useParams();
  const report = PHARMACY_REPORTS.find((r) => r.key === name);
  if (!report)
    return (
      <main className="page">
        <Link href="/pharmacy/reports" className="back-link">
          <span aria-hidden="true">←</span> Reports
        </Link>
        <div className="card">
          <h1 className="card-title">We could not find that report</h1>
        </div>
      </main>
    );
  return <ReportView report={report} base="/pharmacy/reports" />;
}