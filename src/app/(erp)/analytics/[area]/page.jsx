// frontend/src/app/(erp)/analytics/[area]/page.jsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AREAS } from "@/lib/analytics";
import AnalyticsView from "@/components/analytics/AnalyticsView";

export default function AnalyticsAreaPage() {
  const { area } = useParams();
  const a = AREAS.find((x) => x.key === area);

  return (
    <main className="page page-wide">
      <Link href="/analytics" className="back-link">
        <span aria-hidden="true">←</span> Reports
      </Link>
      {a ? (
        <>
          <h1 className="page-title">{a.title}</h1>
          <p className="card-text">{a.text}. Choose dates to look at a particular period.</p>
          <AnalyticsView endpoint={`/analytics/${a.key}`} title={a.title} exportName={a.key} />
        </>
      ) : (
        <div className="card">
          <h1 className="card-title">We could not find that report</h1>
        </div>
      )}
    </main>
  );
}