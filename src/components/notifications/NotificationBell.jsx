// frontend/src/components/notifications/NotificationBell.jsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { markAllRead, markRead, notificationsOf, safeUrl } from "@/lib/notifications";
import "./notifications.css";

// The bell for the top bar. The red number is how many messages are unread.
export default function NotificationBell() {
  const router = useRouter();
  const box = useRef(null);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(null);
  const [problem, setProblem] = useState("");

  const refreshCount = useCallback(async () => {
    try {
      const s = await apiFetch("/dashboard/summary");
      setUnread(Number(s?.unread_notifications) || 0);
    } catch {
      /* A quiet failure is fine here: the number simply stays as it was. */
    }
  }, []);

  const loadList = useCallback(async () => {
    setProblem("");
    try {
      setRows(notificationsOf(await apiFetch("/notifications?limit=8")));
    } catch (err) {
      setProblem(err.message);
    }
  }, []);

  // Check for new messages now, once a minute, and whenever the person comes back to the tab.
  useEffect(() => {
    refreshCount();
    const timer = setInterval(refreshCount, 60000);
    const back = () => document.visibilityState === "visible" && refreshCount();
    document.addEventListener("visibilitychange", back);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [refreshCount]);

  useEffect(() => {
    if (!open) return;
    loadList();
    const away = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open, loadList]);

  async function openOne(n) {
    setOpen(false);
    if (n.unread) {
      setUnread((c) => Math.max(0, c - 1));
      await markRead(n.id);
    }
    router.push(safeUrl(n.url) || "/notifications");
  }

  async function readAll() {
    try {
      await markAllRead();
      setUnread(0);
      setRows((list) => (list || []).map((n) => ({ ...n, unread: false })));
    } catch (err) {
      setProblem(err.message);
    }
  }

  return (
    <div className="bell" ref={box}>
      <button
        type="button"
        className="bell-button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={unread > 0 ? `Messages. ${unread} not read yet` : "Messages. Nothing new"}
      >
        <svg className="bell-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && <span className="bell-badge">{unread > 99 ? "99+" : unread}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Your messages">
          <div className="bell-head">
            <h2>Your messages</h2>
            {unread > 0 && (
              <button type="button" className="link-button" onClick={readAll}>
                Mark all as read
              </button>
            )}
          </div>
          {problem && <p className="bell-empty" role="alert">{problem}</p>}
          {!problem && rows === null && <p className="bell-empty">Loading…</p>}
          {rows && rows.length === 0 && <p className="bell-empty">You have no messages yet.</p>}
          {rows && rows.length > 0 && (
            <ul className="bell-list">
              {rows.map((n) => (
                <li key={n.id}>
                  <button type="button" className={`note-item${n.unread ? " is-unread" : ""}`} onClick={() => openOne(n)}>
                    {n.message}
                    <span className="note-time">{timeAgo(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="bell-foot">
            <Link href="/notifications" onClick={() => setOpen(false)}>
              See all messages
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}