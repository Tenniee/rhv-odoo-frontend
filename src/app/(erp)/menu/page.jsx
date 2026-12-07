// frontend/src/app/(erp)/menu/page.jsx
"use client";

import Link from "next/link";
import { useAuth } from "@/lib/AuthProvider";
import { SHORTCUTS, canSee } from "@/config/shortcuts";

// Everything in one place. This is the "Menu" button on a phone.
export default function MenuPage() {
  const { permissions, roles } = useAuth();
  const items = SHORTCUTS.filter((s) => canSee(s, permissions, roles));

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Menu</h1>
        <p className="home-date">Choose where you would like to go.</p>
      </header>

      <div className="tiles">
        {items.map((s) => (
          <Link key={s.key} href={s.href} className="tile">
            <span className="tile-icon" aria-hidden="true">
              {s.icon}
            </span>
            <span className="tile-title">{s.title}</span>
            <span className="tile-text">{s.text}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}