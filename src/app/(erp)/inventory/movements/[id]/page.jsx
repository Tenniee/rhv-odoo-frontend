// frontend/src/app/(erp)/inventory/movements/[id]/page.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { apiFetch } from "@/lib/api";
import MovementView from "@/components/inventory/MovementView";

// Opens any past stock movement from the history list. We do not always know
// whether it was a receipt or an issue, so if it is not said, try both.
function Opener() {
  const { id } = useParams();
  const hint = useSearchParams().get("kind");
  const [kind, setKind] = useState(hint === "receipt" || hint === "issue" ? hint : null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (kind) return;
    let live = true;
    (async () => {
      try {
        const m = await apiFetch(`/inventory/movements/${id}`);
        const t = String((m?.movement ?? m)?.movement_type || "").toLowerCase();
        if (live) setKind(t === "receipt" || t === "issue" ? t : "other");
        return;
      } catch {
        /* older servers: try receipts then issues */
      }
      for (const [k, path] of [["receipt", "receipts"], ["issue", "issues"]]) {
        try {
          await apiFetch(`/inventory/${path}/${id}`);
          if (live) setKind(k);
          return;
        } catch {
          /* try the next kind */
        }
      }
      if (live) setMissing(true);
    })();
    return () => {
      live = false;
    };
  }, [id, kind]);

  if (kind) return <MovementView kind={kind} id={id} />;
  return (
    <main className="page page-wide">
      <Link href="/inventory/history" className="back-link">
        <span aria-hidden="true">←</span> Stock history
      </Link>
      {missing ? (
        <div className="card">
          <h2 className="card-title">We could not open this one</h2>
          <p className="card-text">It may not exist, or you may not be allowed to see it.</p>
        </div>
      ) : (
        <div className="skeleton" aria-hidden="true" />
      )}
    </main>
  );
}

export default function MovementPage() {
  return (
    <Suspense fallback={<div className="page page-wide"><div className="skeleton" aria-hidden="true" /></div>}>
      <Opener />
    </Suspense>
  );
}