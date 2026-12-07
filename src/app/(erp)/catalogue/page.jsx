// frontend/src/app/(erp)/catalogue/page.jsx
"use client";

import Link from "next/link";

const AREAS = [
  { href: "/catalogue/items", icon: "🧴", title: "Items", text: "Everything the hospital stocks and uses" },
  { href: "/catalogue/suppliers", icon: "🚚", title: "Suppliers", text: "Who we buy from" },
  { href: "/catalogue/categories", icon: "🗂", title: "Categories", text: "Groups such as Medicines or Cleaning" },
  { href: "/catalogue/units", icon: "⚖", title: "Units", text: "How items are counted: box, bottle, pair" },
];

export default function CataloguePage() {
  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Items and suppliers</h1>
        <p className="home-date">Choose what you would like to look at or change.</p>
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