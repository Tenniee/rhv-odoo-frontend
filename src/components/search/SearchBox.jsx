// frontend/src/components/search/SearchBox.jsx
"use client";

import { useEffect, useId, useState } from "react";

export const SEARCH_PROMPT = "Search by request number, employee, item, or supplier";

// One clear box and one clear button. `big` is the large version for the
// Find a record page; the compact version sits in the top bar.
export default function SearchBox({ value = "", onSearch, big = false, loading = false, autoFocus = false, placeholder }) {
  const id = useId();
  const [text, setText] = useState(value);

  // Keep the box in step with the address bar (for example after "Clear").
  useEffect(() => {
    setText(value);
  }, [value]);

  function submit(event) {
    event.preventDefault();
    onSearch(text.trim());
  }

  return (
    <form role="search" className={`searchbox ${big ? "searchbox-big" : ""}`} onSubmit={submit}>
      <label className="sr-only" htmlFor={id}>
        Find a record
      </label>
      <input
        id={id}
        type="search"
        className="searchbox-input"
        placeholder={placeholder ?? (big ? SEARCH_PROMPT : "Find a record…")}
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
        autoFocus={autoFocus}
      />
      <button type="submit" className="searchbox-btn" disabled={loading} aria-busy={loading}>
        {loading ? "Searching…" : "Search"}
      </button>
    </form>
  );
}