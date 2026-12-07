// frontend/src/app/(erp)/analytics/page.jsx
"use client";

import Link from "next/link";
import { AREAS } from "@/lib/analytics";
import AnalyticsView from "@/components/analytics/AnalyticsView";

export default function AnalyticsHome() {
  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Reports</h1>
        <p className="home-date">A look at the whole hospital. Choose an area for more detail. These pages only show, they never change anything.</p>
      </header>

      <div className="tiles">
        {AREAS.map((a) => (
          <Link key={a.key} href={`/analytics/${a.key}`} className="tile">
            <span className="tile-icon" aria-hidden="true">
              {a.icon}
            </span>
            <span className="tile-title">{a.title}</span>
            <span className="tile-text">{a.text}</span>
          </Link>
        ))}
      </div>

      <h2 className="section-title">Overview</h2>
      <AnalyticsView endpoint="/analytics/overview" title="Overview" exportName="overview" />
    </main>
  );
}