// frontend/src/components/layout/BottomNav.jsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Phones only (the CSS hides it on bigger screens): four big buttons at the
// bottom of the screen, within thumb reach.
const ITEMS = [
  { href: "/home", icon: "🏠", label: "Home", match: ["/home"] },
  { href: "/tasks", icon: "✔", label: "My tasks", match: ["/tasks"] },
  { href: "/search", icon: "🔍", label: "Find", match: ["/search"] },
  { href: "/menu", icon: "☰", label: "Menu", match: ["/menu", "/inventory", "/catalogue", "/organisation", "/procurement", "/finance", "/pharmacy", "/hr", "/uploads", "/analytics", "/admin", "/account"] },
];

export default function BottomNav() {
  const pathname = usePathname() || "";

  return (
    <nav className="bottomnav" aria-label="Main menu">
      {ITEMS.map((item) => {
        const active = item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
        return (
          <Link key={item.href} href={item.href} className={active ? "bn-on" : ""} aria-current={active ? "page" : undefined}>
            <span className="bn-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}