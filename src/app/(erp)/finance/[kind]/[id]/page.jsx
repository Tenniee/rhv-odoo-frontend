// frontend/src/app/(erp)/finance/[kind]/[id]/page.jsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import FinanceView from "@/components/finance/FinanceView";
import { FINANCE_KINDS } from "@/config/finance";

export default function FinanceRecordPage() {
  const { kind, id } = useParams();
  if (!FINANCE_KINDS[kind])
    return (
      <main className="page">
        <Link href="/finance" className="back-link">
          <span aria-hidden="true">←</span> Finance
        </Link>
        <div className="card">
          <h1 className="card-title">We could not find that page</h1>
        </div>
      </main>
    );
  return <FinanceView kind={kind} id={id} />;
}