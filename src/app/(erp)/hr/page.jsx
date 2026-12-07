// frontend/src/app/(erp)/hr/page.jsx
"use client";

import Link from "next/link";
import { humanize } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";

const TILES = [
  { href: "/hr/employees", icon: "👥", title: "Employees", text: "Find a person and see their profile and leave days" },
  { href: "/hr/leave", icon: "🌴", title: "Leave requests", text: "See, approve or ask for leave" },
  { href: "/hr/leave/new", icon: "📝", title: "Ask for leave", text: "Book leave for a member of staff" },
  { href: "/hr/entitlements", icon: "🎁", title: "Leave days given", text: "How many days each person is allowed" },
  { href: "/uploads/new?area=hr", icon: "📤", title: "Upload from a file", text: "Add many staff or leave records at once" },
  { href: "/hr/reports", icon: "📊", title: "Reports", text: "Leave and number of staff" },
];

export default function HrHome() {
  const { data, error } = useGet("/hr/overview");
  const numbers = Object.entries(data || {}).filter(([, v]) => typeof v === "number");

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Staff and leave</h1>
        <p className="home-date">Choose what you would like to do.</p>
      </header>
      <Alert kind="error">{error}</Alert>
      {numbers.length > 0 && (
        <div className="stats">
          {numbers.map(([k, v]) => (
            <div key={k} className="stat stat-blue">
              <span className="stat-number">{v}</span>
              <span className="stat-label">{humanize(k)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="tiles">
        {TILES.map((t) => (
          <Link key={t.href} href={t.href} className="tile">
            <span className="tile-icon" aria-hidden="true">
              {t.icon}
            </span>
            <span className="tile-title">{t.title}</span>
            <span className="tile-text">{t.text}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}