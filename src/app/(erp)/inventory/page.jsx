// frontend/src/app/(erp)/inventory/page.jsx
"use client";

import Link from "next/link";
import { useGet } from "@/lib/useGet";
import { humanize } from "@/lib/tasks";
import Alert from "@/components/ui/Alert";

const TILES = [
  { href: "/inventory/requests", icon: "📝", title: "Request supplies", text: "Ask the Store for what your department needs" },
  { href: "/inventory/stock", icon: "🔎", title: "Check stock", text: "See how much of each item we have" },
  { href: "/inventory/stock?view=low", icon: "⚠", title: "Running low", text: "Items that need to be ordered" },
  { href: "/inventory/stock?view=expiring", icon: "⏳", title: "Expiring soon", text: "Items close to their expiry date" },
  { href: "/inventory/receive", icon: "📥", title: "Receive goods", text: "Record a delivery into the Store" },
  { href: "/inventory/issue", icon: "📤", title: "Issue stock", text: "Give items out of the Store" },
  { href: "/inventory/transfers", icon: "🚚", title: "Move stock", text: "Send items from one store to another" },
  { href: "/inventory/counts", icon: "🧮", title: "Count stock", text: "Count the shelves and fix differences" },
  { href: "/inventory/adjustments", icon: "🛠", title: "Correct stock", text: "Lost, damaged or found items" },
  { href: "/inventory/history", icon: "📜", title: "Stock history", text: "Everything that went in or out" },
  { href: "/uploads/new?area=store", icon: "📤", title: "Upload from a file", text: "Add many items or stock records at once" },
  { href: "/inventory/reconciliation", icon: "📊", title: "Check the books", text: "Compare stock records for differences" },
];

export default function InventoryHome() {
  const { data, error } = useGet("/inventory/summary");

  // Show whichever top-level numbers the summary contains.
  const LABELS = { products: "Items in stock", inventory_value: "Value of stock", low_stock_lines: "Items running low" };
  const numbers = Object.entries(data || {})
    .filter(([k, v]) => typeof v === "number" || (LABELS[k] && v !== "" && !Number.isNaN(Number(v))))
    .map(([k, raw]) => {
      const v = Number(raw);
      return { key: k, label: LABELS[k] || humanize(k), value: k === "inventory_value" ? `₦${Math.round(v).toLocaleString("en-NG")}` : v.toLocaleString("en-NG") };
    });

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Store and stock</h1>
        <p className="home-date">Choose what you would like to do.</p>
      </header>

      <Alert kind="error">{error}</Alert>

      {numbers.length > 0 && (
        <div className="stats">
          {numbers.map((n) => (
            <div key={n.key} className={`stat ${n.key === "low_stock_lines" && n.value !== "0" ? "stat-red" : "stat-blue"}`}>
              <span className="stat-number">{n.value}</span>
              <span className="stat-label">{n.label}</span>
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