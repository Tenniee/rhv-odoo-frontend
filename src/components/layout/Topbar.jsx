// frontend/src/components/layout/TopBar.jsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, displayName } from "@/lib/AuthProvider";
import SearchBox from "@/components/search/SearchBox";
import NotificationBell from "@/components/notifications/NotificationBell";

// Top bar: title, a clear search box, the messages bell, and the signed-in person.
export default function TopBar({ title }) {
  const { user } = useAuth();
  const router = useRouter();
  const name = displayName(user);

  function search(q) {
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  return (
    <header className="topbar">
      <Link href="/home" className="topbar-title" style={{ color: "inherit", textDecoration: "none" }}>
        {title || "Redeemers Health Village"}
      </Link>

      <div className="topbar-search">
        <SearchBox onSearch={search} />
      </div>

      <div className="topbar-right">
        <NotificationBell />
        {name && <span className="topbar-user">{name}</span>}
        <Link href="/account" className="topbar-link">
          My account
        </Link>
      </div>
    </header>
  );
}