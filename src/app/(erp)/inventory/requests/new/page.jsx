// frontend/src/app/(erp)/inventory/requests/new/page.jsx
"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { recordOf } from "@/lib/org";
import { useIdempotencyKey } from "@/lib/idempotency";
import StockRequestForm from "@/components/requests/StockRequestForm";

export default function NewSupplyRequestPage() {
  const router = useRouter();
  const keyFor = useIdempotencyKey();
  // If saving the items fails, the draft already exists. Keep its id so a
  // second try fills in the same draft instead of making another one.
  const created = useRef(null);

  async function create({ lines }) {
    if (!created.current) {
      const res = recordOf(
        await apiFetch("/stock-requests", {
          method: "POST",
          headers: { "Idempotency-Key": keyFor("new-request") },
        })
      );
      created.current = res?.id ?? res?.request_id ?? res?.request?.id ?? null;
    }
    const id = created.current;
    if (id != null) await apiFetch(`/stock-requests/${id}/lines`, { method: "PUT", body: { lines } });
    router.push(id != null ? `/inventory/requests/${id}` : "/inventory/requests");
  }

  return (
    <main className="page">
      <Link href="/inventory/requests" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">Request supplies</h1>
      <section className="card">
        <p className="card-text">
          Choose what you need from the Store. The request goes in under your own department. We will save it as a draft first, so you can check it before it is sent for approval.
        </p>
        <StockRequestForm submitLabel="Save draft" savingLabel="Saving…" onSubmit={create} onCancel={() => router.push("/inventory/requests")} />
      </section>
    </main>
  );
}