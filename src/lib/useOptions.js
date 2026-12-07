// frontend/src/lib/useOptions.js
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { itemsOf, labelOf } from "@/lib/org";

// Loads the choices for a drop-down list: [{ id, label }].
export function useOptions(endpoint) {
  const [options, setOptions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!endpoint) return;
    apiFetch(endpoint)
      .then((d) => setOptions(itemsOf(d).map((r) => ({ id: r.id, label: labelOf(r) }))))
      .catch((err) => setError(err.message));
  }, [endpoint]);

  return { options, error };
}