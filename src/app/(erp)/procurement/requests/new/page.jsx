// frontend/src/app/(erp)/procurement/requests/new/page.jsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useIdempotencyKey } from "@/lib/idempotency";
import PurchaseRequestForm from "@/components/procurement/PurchaseRequestForm";

export default function NewPurchaseRequestPage() {
  const router = useRouter();
  const keyFor = useIdempotencyKey();

  async function create(body) {
    const res = await apiFetch("/procurement/requests", {
      method: "POST",
      body,
      headers: { "Idempotency-Key": keyFor(JSON.stringify(body)) },
    });
    router.push(res?.id ? `/procurement/requests/${res.id}` : "/procurement/requests");
  }

  return (
    <main className="page">
      <Link href="/procurement/requests" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">New purchase request</h1>
      <section className="card">
        <p className="card-text">
          Choose what we need to buy. It is saved as a draft first, so you can check it before it goes for approval.
        </p>
        <PurchaseRequestForm submitLabel="Save draft" savingLabel="Saving…" onSubmit={create} onCancel={() => router.push("/procurement/requests")} />
      </section>
    </main>
  );
}