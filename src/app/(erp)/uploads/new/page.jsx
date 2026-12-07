// frontend/src/app/(erp)/uploads/new/page.jsx
"use client";

import { Suspense } from "react";
import ImportWizard from "@/components/imports/ImportWizard";

export default function NewUploadPage() {
  return (
    <Suspense fallback={<main className="page"><div className="skeleton" aria-hidden="true" /></main>}>
      <ImportWizard />
    </Suspense>
  );
}