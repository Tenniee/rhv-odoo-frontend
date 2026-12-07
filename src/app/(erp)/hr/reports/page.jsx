// frontend/src/app/(erp)/hr/reports/page.jsx
"use client";

import Link from "next/link";
import { HR_REPORTS } from "@/config/hr";

export default function HrReportsHome() {
  return (
    <main className="page page-wide">
      <Link href="/hr" className="back-link">
        <span aria-hidden="true">←</span> Staff and leave
      </Link>
      <header className="home-hello">
        <h1 className="page-title">HR reports</h1>
        <p className="home-date">Choose a report to see.</p>
      </header>
      <div className="tiles">
        {HR_REPORTS.map((r) => (
          <Link key={r.key} href={`/hr/reports/${r.key}`} className="tile">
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