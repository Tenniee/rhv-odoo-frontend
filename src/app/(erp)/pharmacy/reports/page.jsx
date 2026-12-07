// frontend/src/app/(erp)/pharmacy/reports/page.jsx
"use client";

import Link from "next/link";
import { PHARMACY_REPORTS } from "@/config/pharmacy";

export default function PharmacyReportsHome() {
  return (
    <main className="page page-wide">
      <Link href="/pharmacy" className="back-link">
        <span aria-hidden="true">←</span> Pharmacy
      </Link>
      <header className="home-hello">
        <h1 className="page-title">Pharmacy reports</h1>
        <p className="home-date">Choose a report to see.</p>
      </header>
      <div className="tiles">
        {PHARMACY_REPORTS.map((r) => (
          <Link key={r.key} href={`/pharmacy/reports/${r.key}`} className="tile">
            <span className="tile-icon" aria-hidden="true">
              {r.icon}
            </span>
            <span className="tile-title">{r.title}</span>
            <span className="tile-text">{r.text}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}