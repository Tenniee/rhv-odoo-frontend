// frontend/src/app/(erp)/uploads/history/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { batchOf, importStatus } from "@/lib/imports";
import { shortDate } from "@/lib/tasks";

export default function UploadHistoryPage() {
  return (
    <EntityList
      title="Earlier uploads"
      intro="Files you have uploaded. Tap one to see what it did."
      endpoint="/imports/history"
      backHref="/uploads"
      addHref="/uploads/new"
      addLabel="Upload a file"
      emptyTitle="No uploads yet"
      emptyText="Press “Upload a file” to add many records at once."
      toRow={(raw) => {
        const b = batchOf(raw);
        return {
          key: b.id,
          href: `/uploads/${b.id}`,
          icon: "📤",
          title: b.typeLabel,
          subtitle: [b.file, importStatus(b.status, b.waitingApproval).label, b.createdAt ? shortDate(b.createdAt) : ""].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}