// frontend/src/app/(erp)/search/page.jsx
"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { groupResults } from "@/config/records";
import SearchBox from "@/components/search/SearchBox";
import ResultGroup from "@/components/search/ResultGroup";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

const MIN_LETTERS = 2;

function FindRecord() {
  const params = useSearchParams();
  const router = useRouter();
  const q = (params.get("q") || "").trim();

  const [results, setResults] = useState(null); // null = nothing searched yet
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const latest = useRef(0); // ignore answers that arrive late

  const run = useCallback(async (term) => {
    const id = ++latest.current;
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch(`/search?q=${encodeURIComponent(term)}`);
      if (id !== latest.current) return;
      setResults(data?.results ?? []);
    } catch (err) {
      if (id !== latest.current) return;
      setError(err.message);
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (q.length < MIN_LETTERS) {
      latest.current++;
      setResults(null);
      setError("");
      setLoading(false);
      return;
    }
    run(q);
  }, [q, run]);

  function onSearch(text) {
    if (!text) {
      setHint("");
      router.push("/search");
      return;
    }
    if (text.length < MIN_LETTERS) {
      setHint(`Please type at least ${MIN_LETTERS} letters or numbers.`);
      return;
    }
    setHint("");
    if (text === q) run(text); // same words again: search again
    else router.push(`/search?q=${encodeURIComponent(text)}`);
  }

  const groups = groupResults(results);
  const total = results?.length ?? 0;

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Find a record</h1>
        <p className="home-date">Type a name, number, item or supplier, then press Search.</p>
      </header>

      <SearchBox big autoFocus value={q} onSearch={onSearch} loading={loading} />
      <Alert kind="error">{hint}</Alert>

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={() => run(q)}>
            Try again
          </Button>
        </div>
      )}

      {loading && !results && (
        <>
          <div className="skeleton" aria-hidden="true" />
          <div className="skeleton" aria-hidden="true" />
        </>
      )}

      {!error && results && total === 0 && (
        <div className="card">
          <h2 className="card-title">We could not find “{q}”</h2>
          <p className="card-text">
            Please check the spelling, or try fewer words. You can also search for just a number or a
            surname.
          </p>
        </div>
      )}

      {!error && total > 0 && (
        <>
          <p className="card-text" role="status">
            Found {total} {total === 1 ? "result" : "results"} for <strong>“{q}”</strong>
          </p>
          {groups.map((g) => (
            <ResultGroup key={g.key} group={g} />
          ))}
        </>
      )}

      {!q && !loading && (
        <div className="card">
          <h2 className="card-title">What can I search for?</h2>
          <ul className="search-tips">
            <li>A request number, like the one on a supply request</li>
            <li>An employee’s name</li>
            <li>An item, like “gloves” or “paracetamol”</li>
            <li>A supplier’s name, or a bill number</li>
          </ul>
          <p className="card-text">You will only see records you are allowed to see.</p>
        </div>
      )}
    </main>
  );
}

// useSearchParams must sit inside Suspense in the Next.js app router.
export default function FindRecordPage() {
  return (
    <Suspense fallback={<div className="page page-wide"><div className="skeleton" aria-hidden="true" /></div>}>
      <FindRecord />
    </Suspense>
  );
}