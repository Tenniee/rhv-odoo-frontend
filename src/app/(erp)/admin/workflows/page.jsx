// frontend/src/app/(erp)/admin/workflows/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { humanize } from "@/lib/tasks";

// "stock_request.submitted" -> "stock request submitted"
const eventWords = (key) => key.replace(/[._]/g, " ");

export default function WorkflowsPage() {
  return (
    <EntityList
      title="Approval workflows"
      intro="Who has to approve each kind of request, and in which order."
      endpoint="/admin/workflows"
      backHref="/admin"
      addHref="/admin/workflows/new"
      addLabel="Add a workflow"
      emptyTitle="No workflows yet"
      emptyText="Press “Add a workflow” to create one."
      toRow={(w) => ({
        key: w.id,
        href: `/admin/workflows/${w.id}`,
        icon: "🔀",
        title: w.name || humanize(w.code || ""),
        subtitle: [
          w.version_no ? `Live: version ${w.version_no}` : "Not live yet",
          // A live workflow with no start event never runs, so say so in the list.
          w.version_no ? (w.trigger_key ? `Starts on: ${eventWords(w.trigger_key)}` : "No start event set") : "",
          w.is_active === false ? "Switched off" : "",
        ].filter(Boolean).join(" · "),
      })}
    />
  );
}