// frontend/src/components/home/Shortcuts.jsx
"use client";

import Link from "next/link";
import { useAuth } from "@/lib/AuthProvider";
import { SHORTCUTS, canSee } from "@/config/shortcuts";

// Big tappable tiles for the things people do most.
export default function Shortcuts({ permissions }) {
  const { roles } = useAuth();
  const items = SHORTCUTS.filter((s) => canSee(s, permissions, roles));

  return (
    <section aria-labelledby="shortcuts-heading" className="home-section">
      <h2 className="section-title" id="shortcuts-heading">
        What would you like to do?
      </h2>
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
    </section>
  );
}