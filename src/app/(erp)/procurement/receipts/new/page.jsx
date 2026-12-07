// frontend/src/app/(erp)/procurement/receipts/new/page.jsx
"use client";

import { Suspense } from "react";
import NewReceipt from "@/components/procurement/NewReceipt";

export default function NewReceiptPage() {
  return (
    <Suspense fallback={<main className="page"><div className="skeleton" aria-hidden="true" /></main>}>
      <NewReceipt />
    </Suspense>
  );
}