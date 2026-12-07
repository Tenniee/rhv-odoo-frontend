// frontend/src/components/organisation/EditableRecord.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { recordOf, toInitial } from "@/lib/org";
import RecordForm from "@/components/organisation/RecordForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// A detail page: the details in plain rows, an "Edit details" button that
// swaps them for the form, and room for extra sections (`extra`).
export default function EditableRecord({ path, fields, nameOf, backHref, backLabel, extra, facts }) {
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState("");

  // `silent` reloads without hiding the page behind a loading box.
  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError("");
      try {
        setRecord(recordOf(await apiFetch(path)));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [path]
  );

  useEffect(() => {
    load();
  }, [load]);

  async function save(payload) {
    await apiFetch(path, { method: "PATCH", body: payload });
    await load(true);
    setEditing(false);
    setSaved("Your changes have been saved.");
  }

  return (
    <main className="page page-wide">
      <Link href={backHref} className="back-link">
        <span aria-hidden="true">←</span> {backLabel}
      </Link>

      {loading && <div className="skeleton" aria-hidden="true" />}

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={() => load()}>
            Try again
          </Button>
        </div>
      )}

      {record && (
        <>
          <h1 className="page-title">{nameOf(record) || "Details"}</h1>
          <Alert kind="success">{saved}</Alert>

          <section className="card">
            <h2 className="card-title">Details</h2>

            {editing ? (
              <RecordForm
                fields={fields.filter((f) => !f.createOnly)}
                initial={toInitial(record, fields)}
                mode="edit"
                submitLabel="Save changes"
                savingLabel="Saving…"
                onSubmit={save}
                onCancel={() => setEditing(false)}
              />
            ) : (
              <>
                <dl className="detail-list">
                  {(facts ? facts(record) : []).map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || <span className="muted">Not filled in</span>}</dd>
                    </div>
                  ))}
                  {fields.map((f) => {
                    const value = f.view ? f.view(record) : record[f.key];
                    return (
                      <div key={f.key}>
                        <dt>{f.label}</dt>
                        <dd>{value || <span className="muted">Not filled in</span>}</dd>
                      </div>
                    );
                  })}
                </dl>
                <div>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSaved("");
                      setEditing(true);
                    }}
                  >
                    Edit details
                  </Button>
                </div>
              </>
            )}
          </section>

          {extra && extra(record, () => load(true))}
        </>
      )}
    </main>
  );
}