// frontend/src/lib/useGet.js
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";

// Loads one URL and keeps the answer, a loading flag and a plain error
// message. Pass null to wait. Late answers from an older URL are ignored.
export function useGet(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState("");
  const latest = useRef(0);

  const load = useCallback(async () => {
    if (!url) return;
    const id = ++latest.current;
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch(url);
      if (id === latest.current) setData(result);
    } catch (err) {
      if (id === latest.current) setError(err.message);
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}