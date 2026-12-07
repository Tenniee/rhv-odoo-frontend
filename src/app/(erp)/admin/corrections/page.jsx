// frontend/src/app/(erp)/admin/corrections/page.jsx
"use client";

import AuditList from "@/components/admin/AuditList";

export default function CorrectionsPage() {
  return <AuditList title="Corrections" intro="Changes that were made to put a mistake right." endpoint="/admin/corrections" filters={false} />;
}