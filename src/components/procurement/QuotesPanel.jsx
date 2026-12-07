// frontend/src/components/procurement/QuotesPanel.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { money } from "@/lib/format";
import { itemsOf } from "@/lib/org";
import { quoteOf } from "@/lib/procurement";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

// Supplier quotes for one approved purchase request: side by side with the
// cheapest marked, a safe "choose this one" step, and a form to record a quote.
// `lines` are the request's items (from purchaseRequestOf); a quote gives a price for each.
export default function QuotesPanel({ requestId, lines = [], reload, onDone }) {
  const base = `/procurement/requests/${requestId}/quotations`;
  const { data, loading, error, reload: reloadQuotes } = useGet(base);
  const suppliers = useOptions("/suppliers");

  const [adding, setAdding] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [prices, setPrices] = useState({});
  const [choosing, setChoosing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const quotes = itemsOf(data || []).map(quoteOf);
  const amounts = quotes.filter((q) => !q.declined).map((q) => q.price).filter((p) => p != null);
  const lowest = amounts.length > 1 ? Math.min(...amounts) : null;
  const chosen = quotes.find((q) => q.selected);
  const total = lines.reduce((t, l) => t + l.requested * (Number(prices[l.id]) || 0), 0);

  async function addQuote(e) {
    e.preventDefault();
    if (saving) return;
    if (!supplierId) return setFormError("Please choose the supplier.");
    const missing = lines.find((l) => !(Number(prices[l.id]) >= 0) || prices[l.id] === undefined || prices[l.id] === "");
    if (missing) return setFormError(`Please type the price of one “${missing.name}”. Type 0 if the supplier is not quoting for it.`);
    const quoted = lines.filter((l) => Number(prices[l.id]) > 0);
    if (quoted.length === 0) return setFormError("Please type a price for at least one item.");
    setSaving(true);
    setFormError("");
    try {
      const body = {
        supplier_id: supplierId,
        lines: quoted.map((l) => ({
          purchase_request_line_id: l.id,
          product_id: l.productId,
          unit_id: l.unitId,
          quantity: l.requested,
          unit_price: Number(prices[l.id]),
          tax_amount: 0,
        })),
      };
      if (validUntil) body.valid_until = validUntil;
      await apiFetch(base, { method: "POST", body });
      setAdding(false);
      setSupplierId("");
      setValidUntil("");
      setPrices({});
      onDone("The quote has been saved.");
      await reloadQuotes();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function choose(q) {
    if (saving) return;
    setSaving(true);
    setFormError("");
    try {
      await apiFetch(`/procurement/quotations/${q.id}/select`, { method: "POST" });
      setChoosing(null);
      onDone(`You chose ${q.supplier}. You can now create a purchase order.`);
      await reloadQuotes();
      await reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card" aria-labelledby="quotes-title">
      <h2 className="card-title" id="quotes-title">
        Supplier quotes
      </h2>

      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      <Alert kind="error">{error}</Alert>
      {data && quotes.length === 0 && <p className="card-text">No quotes recorded yet.</p>}

      {quotes.length > 0 && (
        <table className="compare">
          <thead>
            <tr>
              <th>Supplier</th>
              <th>Price</th>
              <th>Valid until</th>
              <th>
                <span className="sr-only">Choose</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((q) => (
              <tr key={q.id} className={q.selected ? "compare-chosen" : ""}>
                <td data-label="Supplier">
                  <strong>{q.supplier}</strong>
                  {q.selected && <span className="status status-blue">Chosen</span>}
                  {q.declined && <span className="status status-plain">Not chosen</span>}
                  {!q.declined && lowest != null && q.price === lowest && <span className="status status-plain">Lowest price</span>}
                  {q.reference && <span className="result-type">Ref: {q.reference}</span>}
                </td>
                <td data-label="Price">{q.price != null ? money(q.price) : "Not given"}</td>
                <td data-label="Valid until">{q.validUntil || "Not given"}</td>
                <td data-label="">
                  {!chosen && !q.declined && choosing !== q.id && (
                    <Button variant="secondary" onClick={() => setChoosing(q.id)} disabled={saving}>
                      Choose this one
                    </Button>
                  )}
                  {choosing === q.id && (
                    <div className="review-box review-box-inline">
                      <p className="card-text">
                        Choose <strong>{q.supplier}</strong>
                        {q.price != null && <> at {money(q.price)}</>}? The other quotes will be marked “Not chosen”.
                      </p>
                      <div className="decision-buttons">
                        <Button onClick={() => choose(q)} loading={saving} loadingText="Saving…">
                          Yes, choose
                        </Button>
                        <Button variant="secondary" onClick={() => setChoosing(null)} disabled={saving}>
                          Go back
                        </Button>
                      </div>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!chosen && quotes.length > 0 && <p className="card-text">Look at the prices, then choose the best supplier.</p>}

      {chosen && (
        <div className="next-step">
          <strong>Ready to order:</strong> you chose {chosen.supplier}.{" "}
          <Link href={`/procurement/orders/new?request=${requestId}`} className="btn btn-primary" style={{ marginTop: "0.75rem" }}>
            Create purchase order
          </Link>
        </div>
      )}

      {!chosen && (adding ? (
        <form className="form-stack" onSubmit={addQuote} noValidate>
          <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
            Record a supplier quote
          </h3>
          <SelectField label="Which supplier?" options={suppliers.options} value={supplierId} onChange={(e) => setSupplierId(e.target.value)} disabled={saving} />
          {lines.map((l) => (
            <TextField
              key={l.id}
              label={`${l.name}: price of one ${l.unit || "unit"} (₦)`}
              hint={`We need ${l.requested}${l.unit ? ` ${l.unit}` : ""}. Type 0 if the supplier is not quoting for this item.`}
              type="number"
              inputMode="decimal"
              min="0"
              value={prices[l.id] ?? ""}
              onChange={(e) => setPrices((p) => ({ ...p, [l.id]: e.target.value }))}
              disabled={saving}
            />
          ))}
          <p className="card-text">
            Total: <strong>{money(total)}</strong>
          </p>
          <TextField label="Price valid until" hint="Optional." type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} disabled={saving} />
          <Alert kind="error">{suppliers.error}</Alert>
          <Alert kind="error">{formError}</Alert>
          <div className="decision-buttons">
            <Button type="submit" loading={saving} loadingText="Saving…">
              Save quote
            </Button>
            <Button variant="secondary" onClick={() => setAdding(false)} disabled={saving}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <Alert kind="error">{formError}</Alert>
          <div>
            <Button variant="secondary" onClick={() => setAdding(true)}>
              + Record a supplier quote
            </Button>
          </div>
        </>
      ))}
    </section>
  );
}