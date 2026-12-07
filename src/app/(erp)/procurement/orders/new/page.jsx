// frontend/src/app/(erp)/procurement/orders/new/page.jsx
"use client";

import { Suspense } from "react";
import NewOrder from "@/components/procurement/NewOrder";

export default function NewPurchaseOrderPage() {
  return (
    <Suspense fallback={<main className="page"><div className="skeleton" aria-hidden="true" /></main>}>
      <NewOrder />
    </Suspense>
  );
}