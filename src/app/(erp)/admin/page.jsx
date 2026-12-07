// frontend/src/app/(erp)/admin/page.jsx
"use client";

import Link from "next/link";

const GROUPS = [
  {
    title: "People and access",
    tiles: [
      { href: "/admin/users", icon: "👤", title: "Users", text: "Sign-in accounts, passwords and sessions" },
      { href: "/admin/roles", icon: "🛡", title: "Roles and access", text: "What each kind of person is allowed to do" },
    ],
  },
  {
    title: "How the system works",
    tiles: [
      { href: "/admin/workflows", icon: "🔀", title: "Approval workflows", text: "Who approves what, and in which order" },
      { href: "/admin/settings", icon: "⚙", title: "Settings", text: "Rules such as approval for uploads" },
    ],
  },
  {
    title: "Checking and keeping watch",
    tiles: [
      { href: "/admin/audit", icon: "📜", title: "Audit history", text: "Who did what, and when" },
      { href: "/admin/corrections", icon: "✏", title: "Corrections", text: "Changes made to fix mistakes" },
      { href: "/admin/system", icon: "💚", title: "System status", text: "Is everything working?" },
      { href: "/admin/numbering", icon: "🔢", title: "Document numbers", text: "How request and order numbers are made" },
      { href: "/admin/integrations", icon: "🔌", title: "Connections", text: "Other systems this one talks to" },
    ],
  },
];

export default function AdminHome() {
  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Administration</h1>
        <p className="home-date">Take care here. Changes affect everyone.</p>
      </header>
      {GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className="section-title">{g.title}</h2>
          <div className="tiles">
            {g.tiles.map((t) => (
              <Link key={t.href} href={t.href} className="tile">
                <span className="tile-icon" aria-hidden="true">
                  {t.icon}
                </span>
                <span className="tile-title">{t.title}</span>
                <span className="tile-text">{t.text}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}