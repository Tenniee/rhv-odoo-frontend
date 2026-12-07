// frontend/src/app/(erp)/inventory/counts/[id]/page.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { docStatus, numberOf } from "@/lib/docs";
import { qtyText } from "@/lib/inventory";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import ConfirmBox from "@/components/admin/ConfirmBox";
import ProductPicker from "@/components/inventory/ProductPicker";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

export default function CountPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useGet(`/inventory/counts/${id}`);
  const stores = useOptions("/locations");
  const [message, setMessage] = useState("");
  const [rows, setRows] = useState([]); // editable lines
  const [adding, setAdding] = useState(null);
  const [addQty, setAddQty] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  const c = data?.count;
  const status = c ? docStatus("count", c.status) : null;
  const store = c ? stores.options.find((o) => String(o.id) === String(c.location_id))?.label : "";

  // Start the boxes from what was last saved.
  useEffect(() => {
    if (!data) return;
    setRows(
      (data.lines || []).map((l) => ({
        key: l.id,
        product_id: l.product_id,
        batch_id: l.batch_id || null,
        name: l.product_name,
        batch: l.batch_no,
        expected: numberOf(l.expected_qty) ?? 0,
        counted: String(numberOf(l.counted_qty) ?? 0),
      }))
    );
  }, [data]);

  const setCounted = (key, v) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, counted: v } : r)));

  function checkRows() {
    const bad = rows.find((r) => r.counted === "" || Number.isNaN(Number(r.counted)) || Number(r.counted) < 0);
    if (bad) {
      setProblem(`“${bad.name}”: please type the number you counted (0 or more).`);
      return false;
    }
    return true;
  }

  const body = () => ({
    lines: rows.map((r) => ({ product_id: r.product_id, ...(r.batch_id ? { batch_id: r.batch_id } : {}), counted_qty: Number(r.counted) })),
  });

  async function save() {
    if (saving || !checkRows()) return;
    if (rows.length === 0) return setProblem("There is nothing to save. Add an item first.");
    setSaving(true);
    setProblem("");
    try {
      await apiFetch(`/inventory/counts/${id}/lines`, { method: "PUT", body: body() });
      setMessage("Your counts have been saved.");
      await reload();
    } catch (err) {
      setProblem(err.message);
    } finally {
      setSaving(false);
    }
  }

  function addItem() {
    if (!adding) return setProblem("Please choose an item first.");
    if (!(Number(addQty) >= 0) || addQty === "") return setProblem("Please type how many you counted.");
    if (rows.some((r) => r.product_id === adding.id && !r.batch_id)) return setProblem("That item is already on the list. Change its number there.");
    setRows((rs) => [...rs, { key: `new-${adding.id}`, product_id: adding.id, batch_id: null, name: adding.name, batch: "", expected: 0, counted: addQty }]);
    setAdding(null);
    setAddQty("");
    setProblem("");
  }

  const diff = (r) => (numberOf(r.counted) ?? 0) - r.expected;

  return (
    <main className="page page-wide">
      <Link href="/inventory/counts" className="back-link">
        <span aria-hidden="true">←</span> All counts
      </Link>
      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {c && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{c.count_no || "Stock count"}</h1>
            <p className="home-date">{store}</p>
            <p>
              <span className={`status status-${status.tone}`}>{status.label}</span>
            </p>
          </header>
          <Alert kind="success">{message}</Alert>

          <section className="card">
            <h2 className="card-title">{c.status === "draft" ? "Type what you counted" : "Counted and expected"}</h2>
            {c.status === "draft" && <p className="card-text">“Records say” is what the system thinks is there. Type what you really counted in the box.</p>}
            {rows.length === 0 && <p className="card-text">No items on this count yet.</p>}
            <ul className="review-lines">
              {rows.map((r) =>
                c.status === "draft" ? (
                  <li key={r.key}>
                    <span className="result-label">{r.name}</span>
                    <span className="result-type">
                      {[r.batch ? `Batch ${r.batch}` : "", `Records say: ${qtyText(r.expected, "")}`].filter(Boolean).join(" · ")}
                    </span>
                    <TextField
                      label="Counted"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={r.counted}
                      onChange={(e) => setCounted(r.key, e.target.value)}
                      disabled={saving}
                    />
                  </li>
                ) : (
                  <li key={r.key}>
                    <span className="result-label">{r.name}</span>
                    <span className={`stock-qty ${diff(r) === 0 ? "" : "ledger-change " + (diff(r) > 0 ? "up" : "down")}`}>
                      {diff(r) === 0 ? "Matches" : `${diff(r) > 0 ? "+" : ""}${qtyText(diff(r), "")}`}
                    </span>
                    <span className="result-type">
                      {[r.batch ? `Batch ${r.batch}` : "", `Records: ${qtyText(r.expected, "")}`, `Counted: ${qtyText(r.counted, "")}`].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                )
              )}
            </ul>
          </section>

          {c.status === "draft" && (
            <>
              <section className="card form-stack">
                <h2 className="card-title">Found something that is not on the list?</h2>
                <ProductPicker stockOnly value={adding} onChange={setAdding} label="Which item?" />
                {adding && (
                  <TextField label={`How many did you count?${adding.unit ? ` (${adding.unit})` : ""}`} type="number" inputMode="decimal" min="0" value={addQty} onChange={(e) => setAddQty(e.target.value)} />
                )}
                <div>
                  <Button variant="secondary" onClick={addItem}>
                    Add to the count
                  </Button>
                </div>
              </section>

              <section className="card form-stack">
                <Alert kind="error">{problem}</Alert>
                <div className="decision-buttons">
                  <Button onClick={save} loading={saving} loadingText="Saving…">
                    Save my counts
                  </Button>
                </div>
                <ConfirmBox
                  button="I have finished counting"
                  variant="primary"
                  explain="Your counts will be saved and the count will be locked. You can then apply the differences to the stock records."
                  details={[["Store", store || "–"], ["Items", String(rows.length)]]}
                  confirm="Yes, I am finished"
                  saving="Submitting…"
                  disabled={rows.length === 0}
                  onConfirm={async () => {
                    if (!checkRows()) throw new Error(problem || "Please check the numbers you typed.");
                    await apiFetch(`/inventory/counts/${id}/lines`, { method: "PUT", body: body() });
                    await apiFetch(`/inventory/counts/${id}/submit`, { method: "POST" });
                    return "Count submitted. Check the differences below.";
                  }}
                  onDone={async (m) => {
                    setMessage(m);
                    await reload();
                  }}
                />
              </section>
            </>
          )}

          {c.status === "submitted" && (
            <section className="card">
              <h2 className="card-title">Update the stock records?</h2>
              <p className="card-text">This changes the records so they match what you counted. Anything marked “Matches” stays as it is.</p>
              <ConfirmBox
                button="Apply the differences"
                variant="primary"
                explain="The stock records will be changed to match your count. This is recorded in the stock history."
                details={[["Store", store || "–"], ["Items with a difference", String(rows.filter((r) => diff(r) !== 0).length)]]}
                confirm="Yes, update the records"
                saving="Updating…"
                onConfirm={async () => {
                  await apiFetch(`/inventory/counts/${id}/apply`, { method: "POST" });
                  return "Done. The stock records now match your count.";
                }}
                onDone={async (m) => {
                  setMessage(m);
                  await reload();
                }}
              />
            </section>
          )}

          {c.status === "applied" && c.applied_movement_id && (
            <section className="card">
              <p className="card-text">The differences were recorded as a stock change.</p>
              <Link href={`/inventory/movements/${c.applied_movement_id}`} className="back-link">
                See the stock change →
              </Link>
            </section>
          )}
        </>
      )}
    </main>
  );
}