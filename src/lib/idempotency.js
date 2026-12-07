// frontend/src/lib/idempotency.js
"use client";

import { useRef } from "react";

const fresh = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(16).slice(2)}`;

// A key for the "Idempotency-Key" header. The same key is handed back while
// the request is unchanged (so pressing the button twice, or retrying after
// a bad connection, cannot do the work twice). Change anything in the
// request and a new key is made.
//
//   const keyFor = useIdempotencyKey();
//   headers: { "Idempotency-Key": keyFor(JSON.stringify(body)) }
export function useIdempotencyKey() {
  const ref = useRef({ sig: null, key: null });
  return (signature) => {
    if (ref.current.sig !== signature) ref.current = { sig: signature, key: fresh() };
    return ref.current.key;
  };
}