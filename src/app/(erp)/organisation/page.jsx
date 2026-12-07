// frontend/src/app/(erp)/organisation/page.jsx
"use client";

import Link from "next/link";

const AREAS = [
  { href: "/organisation/departments", icon: "🏢", title: "Departments", text: "Wards, units and who manages them" },
  { href: "/organisation/locations", icon: "📍", title: "Locations", text: "Stores and places where stock is kept" },
  { href: "/organisation/employees", icon: "👥", title: "Employees", text: "Staff directory and profiles" },
];

export default function OrganisationPage() {
  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Staff and departments</h1>
        <p className="home-date">Choose what you would like to look at.</p>
      </header>

      <div className="tiles">
        {AREAS.map((a) => (
          <Link key={a.href} href={a.href} className="tile">
            <span className="tile-icon" aria-hidden="true">
              {a.icon}
            </span>
            <span className="tile-title">{a.title}</span>
            <span className="tile-text">{a.text}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}