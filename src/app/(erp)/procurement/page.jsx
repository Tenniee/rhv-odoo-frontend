// frontend/src/app/(erp)/procurement/page.jsx
"use client";

import Link from "next/link";

const TILES = [
  { href: "/procurement/requests", icon: "📝", title: "Purchase requests", text: "Ask to buy something, and compare supplier prices" },
  { href: "/procurement/orders", icon: "🧾", title: "Purchase orders", text: "Orders placed with suppliers" },
  { href: "/procurement/orders", icon: "🚚", title: "Record goods received", text: "A delivery has arrived. Open its order and press the green button" },
  { href: "/procurement/shortages", icon: "⚠", title: "Still to order", text: "Approved items that are not on an order yet" },
];

export default function ProcurementHome() {
  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Purchasing</h1>
        <p className="home-date">Choose what you would like to do.</p>
      </header>
      <div className="tiles">
        {TILES.map((t) => (
          <Link key={t.title} href={t.href} className="tile">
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