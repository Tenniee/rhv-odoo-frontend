// frontend/src/app/(erp)/notifications/page.jsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { timeAgo } from "@/lib/format";
import { markAllRead, markRead, notificationsOf, safeUrl } from "@/lib/notifications";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import "@/components/notifications/notifications.css";

// Every message the person has received. Opening one takes them to the record.
export default function NotificationsPage() {
  const router = useRouter();
  const [onlyNew, setOnlyNew] = useState(false);
  const { data, loading, error, reload } = useGet(`/notifications?limit=100${onlyNew ? "&unread_only=true" : ""}`);
  const [problem, setProblem] = useState("");
  const rows = data ? notificationsOf(data) : [];
  const unread = rows.filter((n) => n.unread).length;

  async function openOne(n) {
    if (n.unread) await markRead(n.id);
    router.push(safeUrl(n.url) || "/notifications");
    reload();
  }

  async function readAll() {
    setProblem("");
    try {
      await markAllRead();
      await reload();
    } catch (err) {
      setProblem(err.message);
    }
  }

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Your messages</h1>
        <p>{unread > 0 ? `${unread} not read yet` : "You are all caught up."}</p>
      </header>

      <div className="note-page-tools">
        <button type="button" aria-pressed={!onlyNew} onClick={() => setOnlyNew(false)}>All messages</button>
        <button type="button" aria-pressed={onlyNew} onClick={() => setOnlyNew(true)}>Not read yet</button>
        {unread > 0 && (
          <Button variant="secondary" onClick={readAll}>
            Mark all as read
          </Button>
        )}
      </div>

      <Alert kind="error">{problem || error}</Alert>
      {loading && !data && <div className="skeleton" aria-hidden="true" />}

      {data && rows.length === 0 && (
        <div className="card">
          <h2 className="card-title">{onlyNew ? "Nothing new" : "No messages yet"}</h2>
          <p className="card-text">When something needs you, such as a request to approve, it will appear here.</p>
        </div>
      )}

      {rows.length > 0 && (
        <ul className="note-page-list">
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
    </main>
  );
}