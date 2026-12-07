// frontend/src/app/(erp)/finance/reports/page.jsx
"use client";

import Link from "next/link";
import { REPORTS } from "@/config/finance";

export default function ReportsHome() {
  const groups = [...new Set(REPORTS.map((report) => report.group || "Other reports"))];
  return (
    <main className="page page-wide">
      <Link href="/finance" className="back-link">
        <span aria-hidden="true">←</span> Finance
      </Link>
      <header className="home-hello">
        <h1 className="page-title">Reports</h1>
        <p className="home-date">Choose a report to see.</p>
      </header>
      {groups.map((group) => <section key={group}>
        <h2 className="section-title">{group}</h2>
        <div className="tiles">
          {REPORTS.filter((r) => (r.group || "Other reports") === group).map((r) => (
            <Link key={r.key} href={`/finance/reports/${r.key}`} className="tile">
              <span className="tile-icon" aria-hidden="true">{r.icon}</span>
              <span className="tile-title">{r.title}</span>
              <span className="tile-text">{r.text}</span>
            </Link>
          ))}
        </div>
      </section>)}
    </main>
  );
}
