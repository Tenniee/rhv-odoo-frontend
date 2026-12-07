// frontend/src/components/admin/AuditList.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { itemsOf, fullName } from "@/lib/org";
import { timeAgo } from "@/lib/format";
import { humanize, shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import SearchBox from "@/components/search/SearchBox";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

// A read-only history: who, what, when. Optional search and dates.
export default function AuditList({ title, intro, endpoint, filters = true }) {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState({ from: "", to: "" });

  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (applied.from) p.set("date_from", applied.from);
  if (applied.to) p.set("date_to", applied.to);
  const { data, loading, error, reload } = useGet(`${endpoint}${p.toString() ? `?${p}` : ""}`);
  const rows = itemsOf(data || []);

  return (
    <main className="page page-wide">
      <Link href="/admin" className="back-link">
        <span aria-hidden="true">←</span> Administration
      </Link>
      <h1 className="page-title">{title}</h1>
      <p className="card-text">{intro}</p>

      {filters && (
        <>
          <SearchBox big value={q} onSearch={setQ} loading={loading} placeholder="Type a name or what happened" />
          <form
            className="card form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              setApplied({ from, to });
            }}
          >
            <TextField label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <TextField label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            <div>
              <Button type="submit">Show</Button>
            </div>
          </form>
        </>
      )}

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {loading && rows.length === 0 && !error && <div className="skeleton" aria-hidden="true" />}
      {!loading && !error && rows.length === 0 && (
        <div className="card">
          <h2 className="card-title">Nothing found</h2>
        </div>
      )}

      <ul className="feed">
        {rows.slice(0, 100).map((r, i) => (
          <li key={r.id ?? i} className="feed-item">
            <span className="feed-text">
              <strong>{r.actor_name || r.user_name || fullName(r.actor) || fullName(r.user) || r.username || "Someone"}</strong>{" "}
              {r.description || r.summary || r.message || humanize(r.action || r.event || "did something")}
              {r.entity_type || r.resource ? ` (${humanize(r.entity_type || r.resource)}${r.entity_id ? ` ${r.entity_id}` : ""})` : ""}
              {r.reason ? `. Reason: ${r.reason}` : ""}
            </span>
            <span className="feed-time">{r.created_at ? `${timeAgo(r.created_at)} · ${shortDate(r.created_at)}` : ""}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}