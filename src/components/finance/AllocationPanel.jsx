// frontend/src/components/finance/AllocationPanel.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { financeOf } from "@/lib/finance";
import { useIdempotencyKey } from "@/lib/idempotency";
import { money } from "@/lib/format";
import { itemsOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

// Using up a payment, credit or cash receipt: say which bill (or revenue) it
// goes to and how much, check the amount left, then confirm. Also lists past
// allocations with a Reverse button, and records refunds on credits.
export default function AllocationPanel({ kind, cfg, f, base, reload, onDone }) {
  const keyFor = useIdempotencyKey();
  const [mode, setMode] = useState(null); // null | "allocate" | "refund" | "reverse"
  const [step, setStep] = useState("form"); // "form" | "review"
  const [target, setTarget] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [reverseOf, setReverseOf] = useState(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const alloc = cfg.alloc;
  const targets = useGet(mode === "allocate" && alloc ? alloc.targetPath : null);
  const choices = itemsOf(targets.data || [])
    .map((r) => financeOf(r, alloc?.targetKind))
    // Only bills that are approved and still owe something, or revenue that is posted, and for the same supplier.
    .filter((t) => t.id != null)
    .filter((t) => (alloc?.targetKind === "bills" ? t.status === "approved" && (t.balance ?? 0) > 0 && (!f.supplierId || t.supplierId === f.supplierId) : t.status === "posted"))
    .map((t) => ({
      id: t.id,
      owing: t.balance ?? t.amount,
      label: [t.number, t.supplier || t.description, t.balance != null ? `owing ${money(t.balance)}` : t.amount != null ? money(t.amount) : ""]
        .filter(Boolean)
        .join(" · "),
    }));
  const chosen = choices.find((c) => String(c.id) === String(target));

  const left = f.unallocated;
  const entered = Number(amount);

  function start(m) {
    setMode(m);
    setStep("form");
    setTarget("");
    setAmount(m === "refund" && left != null ? String(left) : "");
    setReference("");
    setReason("");
    setError("");
  }
  const close = () => {
    setMode(null);
    setReverseOf(null);
    setError("");
  };

  function review(e) {
    e.preventDefault();
    if (mode === "allocate" && !target) return setError(`Please choose the ${alloc.noun}.`);
    if (mode === "refund" && !reference.trim()) return setError("Please type the refund reference.");
    if (mode === "refund" && !reason.trim()) return setError("Please say why the refund is being recorded.");
    if (!(entered > 0)) return setError("Please type an amount. It must be more than zero.");
    if (left != null && entered > left) return setError(`That is more than the ${money(left)} not yet allocated.`);
    if (mode === "allocate" && chosen?.owing != null && entered > chosen.owing)
      return setError(`That is more than the ${money(chosen.owing)} owing on this ${alloc.noun}.`);
    setError("");
    setStep("review");
  }

  async function confirm() {
    if (saving) return;
    if (mode === "reverse" && !reason.trim()) return setError("Please write a short reason first.");
    setSaving(true);
    setError("");
    try {
      if (mode === "allocate") {
        await apiFetch(`${base}/allocations`, {
          method: "POST",
          body: { [alloc.targetKey]: target, amount: entered },
          headers: { "Idempotency-Key": keyFor(`${base}:${target}:${entered}`) },
        });
        onDone(`${money(entered)} has been allocated.`);
      } else if (mode === "refund") {
        await apiFetch(`${base}/refunds`, { method: "POST", body: { amount: entered, external_reference: reference.trim(), reason: reason.trim() } });
        onDone(`The refund of ${money(entered)} has been recorded.`);
      } else {
        await apiFetch(`${base}/allocations/${reverseOf.id}/reverse`, { method: "POST", body: { reason: reason.trim() } });
        onDone("The allocation has been reversed.");
      }
      close();
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const active = f.allocations.filter((a) => !a.reversed);

  return (
    <section className="card" aria-labelledby="alloc-title">
      <h2 className="card-title" id="alloc-title">
        {alloc ? "Where the money has gone" : "Refunds"}
      </h2>

      {left != null && (
        <p className="card-text">
          Not yet allocated: <strong>{money(left)}</strong>
        </p>
      )}

      {active.length > 0 && (
        <ul className="review-lines">
          {active.map((a) => (
            <li key={a.id}>
              <span className="result-label">{a.target}</span>
              <span className="stock-qty">{money(a.amount)}</span>
              {mode !== "reverse" && alloc?.reversible && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setReverseOf(a);
                    start("reverse");
                    setStep("review");
                  }}
                >
                  Reverse
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {f.refunds.length > 0 && (
        <>
          <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
            Refunds received
          </h3>
          <ul className="review-lines">
            {f.refunds.map((x) => (
              <li key={x.id}>
                <span className="result-label">{x.reference}</span>
                <span className="stock-qty">{money(x.amount)}</span>
                {x.reason && <span className="result-type">{x.reason}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      {alloc && active.length === 0 && <p className="card-text">Nothing has been allocated yet.</p>}

      {mode === null && (
        <div className="decision-buttons">
          {alloc && (
            <Button onClick={() => start("allocate")} disabled={left != null && left <= 0}>
              {alloc.verb} a {alloc.noun} with this
            </Button>
          )}
          {cfg.refund && (
            <Button variant="secondary" onClick={() => start("refund")} disabled={left != null && left <= 0}>
              Record a refund
            </Button>
          )}
        </div>
      )}
      <Alert kind="error">{mode === null ? error : ""}</Alert>

      {mode && mode !== "reverse" && step === "form" && (
        <form className="form-stack" onSubmit={review} noValidate>
          {mode === "allocate" && (
            <SelectField
              label={alloc.targetLabel}
              options={choices}
              value={target}
              onChange={(e) => {
                setTarget(e.target.value);
                const c = choices.find((x) => String(x.id) === e.target.value);
                if (c && !amount) setAmount(String(Math.min(left ?? Infinity, c.owing ?? Infinity)).replace("Infinity", ""));
              }}
              disabled={saving}
            />
          )}
          {mode === "refund" && (
            <>
              <TextField label="Refund reference (needed)" hint="For example a transfer number. It must be new." value={reference} onChange={(e) => setReference(e.target.value)} />
              <TextArea label="Why is it being refunded? (needed)" value={reason} onChange={(e) => setReason(e.target.value)} />
            </>
          )}
          <TextField
            label={mode === "refund" ? "Refund amount (₦)" : "How much? (₦)"}
            type="number"
            inputMode="decimal"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <Alert kind="error">{targets.error}</Alert>
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button type="submit">Check</Button>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {mode && step === "review" && (
        <div className="review-box">
          <h3 className="card-title">Please check before you continue</h3>
          {mode === "reverse" ? (
            <>
              <p className="review-line">
                Undo the <strong>{money(reverseOf.amount)}</strong> given to <strong>{reverseOf.target}</strong>. The money goes back to “not yet allocated”.
              </p>
              <TextArea label="Why? (needed)" value={reason} onChange={(e) => setReason(e.target.value)} disabled={saving} />
            </>
          ) : (
            <ul className="review-lines">
              <li>
                <span className="result-label">{mode === "refund" ? "Refund" : `${alloc.verb} ${chosen?.label || alloc.noun}`}</span>
                <span className="stock-qty">{money(entered)}</span>
              </li>
              {left != null && (
                <li>
                  <span className="result-label">Not yet allocated, after this</span>
                  <span className="stock-qty">{money(left - entered)}</span>
                </li>
              )}
              {mode === "allocate" && chosen?.owing != null && (
                <li>
                  <span className="result-label">Still owing on the {alloc.noun}, after this</span>
                  <span className="stock-qty">{money(chosen.owing - entered)}</span>
                </li>
              )}
            </ul>
          )}
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button onClick={confirm} loading={saving} loadingText="Saving…">
              {mode === "reverse" ? "Yes, reverse it" : mode === "refund" ? "Yes, record the refund" : "Yes, allocate it"}
            </Button>
            <Button variant="secondary" onClick={mode === "reverse" ? close : () => setStep("form")} disabled={saving}>
              Go back
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}