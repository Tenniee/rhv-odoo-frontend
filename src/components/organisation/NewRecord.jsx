// frontend/src/components/organisation/NewRecord.jsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { recordOf } from "@/lib/org";
import RecordForm from "@/components/organisation/RecordForm";

// The "Add" page. Saves with POST, then opens the new record.
export default function NewRecord({ path, fields, title, intro, backHref, detailHref, submitLabel, transform }) {
  const router = useRouter();

  async function save(payload) {
    const res = recordOf(await apiFetch(path, { method: "POST", body: transform ? transform(payload) : payload }));
    router.push(res?.id != null ? detailHref(res.id) : backHref);
  }

  return (
    <main className="page">
      <Link href={backHref} className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>
      <h1 className="page-title">{title}</h1>
      <section className="card">
        {intro && <p className="card-text">{intro}</p>}
        <RecordForm
          fields={fields}
          mode="create"
          submitLabel={submitLabel || "Save"}
          savingLabel="Saving…"
          onSubmit={save}
          onCancel={() => router.push(backHref)}
        />
      </section>
    </main>
  );
}