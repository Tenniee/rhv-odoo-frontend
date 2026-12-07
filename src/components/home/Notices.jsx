// frontend/src/components/home/Notices.jsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { timeAgo } from "@/lib/format";

const SEEN_KEY = "erp:seen-notices";
const MAX_SHOWN = 3;
const MAX_REMEMBERED = 200;

function titleOf(n) {
  return n?.title || n?.message || n?.text || "New message";
}

function idOf(n) {
  return n?.id ?? null;
}

function loadSeen() {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveSeen(set) {
  try {
    // keep only the most recent IDs so storage doesn't grow forever
    const ids = Array.from(set).slice(-MAX_REMEMBERED);
    localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  } catch {
    /* storage unavailable, fine */
  }
}

// Unread messages for the person. Once a notice has been displayed it is
// marked as seen and won't appear again on later visits. Hidden completely
// when there is nothing new, so the page stays calm.
export default function Notices({ notifications }) {
  const [seen, setSeen] = useState(null); // null until localStorage is read

  useEffect(() => {
    setSeen(loadSeen());
  }, []);

  const unread = useMemo(() => {
    if (seen === null) return []; // avoid flashing items before we know what's seen
    return (notifications || [])
      .filter((n) => !n?.read && !n?.is_read)
      .filter((n) => {
        const id = idOf(n);
        return id === null || !seen.has(String(id));
      })
      .slice(0, MAX_SHOWN);
  }, [notifications, seen]);

  // Mark what we just showed as seen, so it's gone next time.
  // Runs after render, so the current view keeps showing them.
  useEffect(() => {
    if (seen === null || unread.length === 0) return;
    const next = new Set(seen);
    let changed = false;
    for (const n of unread) {
      const id = idOf(n);
      if (id !== null && !next.has(String(id))) {
        next.add(String(id));
        changed = true;
      }
    }
    if (changed) saveSeen(next); // save only, don't setSeen, so the list doesn't vanish mid-view
  }, [unread, seen]);

  if (unread.length === 0) return null;

  return (
    <section className="notice-box" aria-labelledby="notices-heading">
      <h2 className="notice-title" id="notices-heading">
        🔔 New messages for you
      </h2>
      <ul className="notice-list">
        {unread.map((n, i) => (
          <li key={n?.id ?? i}>
            <span>{titleOf(n)}</span>
            <span className="feed-time">{timeAgo(n?.created_at || n?.timestamp)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}