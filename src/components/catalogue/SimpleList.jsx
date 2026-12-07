// frontend/src/components/catalogue/SimpleList.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { itemsOf } from "@/lib/org";
import RecordForm from "@/components/organisation/RecordForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// For short lists that are kept on one page (categories and units):
// the list, an "Add" form, and (optionally) an Edit button on each row.
export default function SimpleList({ title, intro, endpoint, fields, addTitle, canEdit = false, line }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [formKey, setFormKey] = useState(0); // changing this empties the Add form
  const [editingId, setEditingId] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setItems(itemsOf(await apiFetch(endpoint)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(payload) {
    await apiFetch(endpoint, { method: "POST", body: payload });
    setMessage("Added. It is now in the list.");
    setFormKey((k) => k + 1);
    await load();
  }

  async function edit(id, payload) {
    await apiFetch(`${endpoint}/${id}`, { method: "PATCH", body: payload });
    setEditingId(null);
    setMessage("Your changes have been saved.");
    await load();
  }

  return (
    <main className="page page-wide">
      <Link href="/catalogue" className="back-link">
        <span aria-hidden="true">←</span> Back
      </Link>

      <header className="home-hello">
        <h1 className="page-title">{title}</h1>
        {intro && <p className="home-date">{intro}</p>}
      </header>

      <Alert kind="success">{message}</Alert>

      <section className="card">
        <h2 className="card-title">{addTitle}</h2>
        <RecordForm
          key={formKey}
          fields={fields}
          mode="create"
          submitLabel="Add to the list"
          savingLabel="Adding…"
          onSubmit={add}
        />
      </section>

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      {loading && !error && <div className="skeleton" aria-hidden="true" />}

      {!loading && !error && items.length === 0 && (
        <div className="card">
          <h2 className="card-title">Nothing here yet</h2>
          <p className="card-text">Use the box above to add the first one.</p>
        </div>
      )}

      <div className="result-list">
        {items.map((item) => (
          <div key={item.id} className="simple-row">
            {editingId === item.id ? (
              <RecordForm
                fields={fields}
                initial={item}
                mode="edit"
                submitLabel="Save changes"
                savingLabel="Saving…"
                onSubmit={(payload) => edit(item.id, payload)}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <span className="result-text">
                  <span className="result-label">{item.name}</span>
                  {line && line(item, items) && <span className="result-type">{line(item, items)}</span>}
                </span>
                {canEdit && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setMessage("");
                      setEditingId(item.id);
                    }}
                  >
                    Edit
                  </Button>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}