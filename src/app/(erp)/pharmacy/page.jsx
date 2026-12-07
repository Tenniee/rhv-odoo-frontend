// frontend/src/app/(erp)/pharmacy/page.jsx
"use client";

import Link from "next/link";
import { money } from "@/lib/format";
import { humanize } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";

const TILES = [
  { href: "/pharmacy/dispense", icon: "💊", title: "Dispense", text: "Give medicine to a patient or a ward" },
  { href: "/pharmacy/issues", icon: "📜", title: "Previous dispensing", text: "Find and check what was given out" },
  { href: "/pharmacy/returns", icon: "↩", title: "Returns", text: "Medicine that has come back" },
  { href: "/pharmacy/stock", icon: "🔎", title: "Pharmacy stock", text: "See what we have and when it expires" },
  { href: "/uploads/new?area=pharmacy", icon: "📤", title: "Upload from a file", text: "Add many records at once" },
  { href: "/pharmacy/reports", icon: "📊", title: "Reports", text: "Dispensing, returns and expiry" },
];

const isMoney = (k) => /amount|total|sales|revenue|value/i.test(k) && !/count|number/i.test(k);

export default function PharmacyHome() {
  const { data, error } = useGet("/pharmacy/overview");
  const numbers = Object.entries(data || {}).filter(([, v]) => typeof v === "number");

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Pharmacy</h1>
        <p className="home-date">Choose what you would like to do.</p>
      </header>

      <Alert kind="error">{error}</Alert>

      {numbers.length > 0 && (
        <div className="stats">
          {numbers.map(([k, v]) => (
            <div key={k} className="stat stat-blue">
              <span className="stat-number">{isMoney(k) ? money(v) : v}</span>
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