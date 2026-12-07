// frontend/src/app/(erp)/admin/audit/page.jsx
"use client";

import AuditList from "@/components/admin/AuditList";

export default function AuditPage() {
  return <AuditList title="Audit history" intro="A record of who did what, and when. It only shows. Nothing here can be changed." endpoint="/admin/audit-logs" />;
}