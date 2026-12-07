// frontend/src/components/organisation/EntityList.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { itemsOf } from "@/lib/org";
import SearchBox from "@/components/search/SearchBox";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// A list page: big Add button, optional search box, one card per record.
// `toRow(item)` says what to show: { key, href, icon, title, subtitle }.
export default function EntityList({
  title,
  intro,
  endpoint,
  addHref,
  addLabel,
  toRow,
  emptyTitle,
  emptyText,
  searchPlaceholder,
  extraHref,
  extraLabel,
  backHref = "/organisation",
}) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const url = q ? `${endpoint}?q=${encodeURIComponent(q)}` : endpoint;
      setItems(itemsOf(await apiFetch(url)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint, q]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main className="page page-wide">
      <Link href={backHref} className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>

      <header className="list-head">
        <div className="home-hello">
          <h1 className="page-title">{title}</h1>
          {intro && <p className="home-date">{intro}</p>}
        </div>
        <div className="list-actions">
          {addHref && (
            <Link href={addHref} className="btn btn-primary">
              + {addLabel}
            </Link>
          )}
          {extraHref && (
            <Link href={extraHref} className="btn btn-secondary">
              {extraLabel}
            </Link>
          )}
        </div>
      </header>

      {searchPlaceholder && (
        <SearchBox big value={q} onSearch={setQ} loading={loading} placeholder={searchPlaceholder} />
      )}

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      {loading && !error && items.length === 0 && <div className="skeleton" aria-hidden="true" />}

      {!loading && !error && items.length === 0 && (
        <div className="card">
          <h2 className="card-title">{q ? `Nobody found for “${q}”` : emptyTitle}</h2>
          <p className="card-text">{q ? "Please check the spelling or try fewer letters." : emptyText}</p>
        </div>
      )}

      {!error && items.length > 0 && (
        <div className="result-list">
          {items.map((item, i) => {
            const r = toRow(item);
            return (
              <Link key={r.key ?? i} href={r.href} className="result-card">
                <span className="result-icon" aria-hidden="true">
                  {r.icon}
                </span>
                <span className="result-text">
                  <span className="result-label">{r.title}</span>
                  {r.subtitle && <span className="result-type">{r.subtitle}</span>}
                </span>
                <span className="result-open" aria-hidden="true">
                  Open →
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}