// frontend/src/components/finance/FinanceView.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { FINANCE_KINDS } from "@/config/finance";
import { FINANCE_ACTIONS, deliveryText, financeOf, financeStatus } from "@/lib/finance";
import { money } from "@/lib/format";
import { toInitial } from "@/lib/org";
import BudgetForm from "@/components/finance/BudgetForm";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import ActionPanel, { pickActions } from "@/components/common/ActionPanel";
import AllocationPanel from "@/components/finance/AllocationPanel";
import RecordForm from "@/components/organisation/RecordForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

const row = (label, value) =>
  value ? (
    <div key={label}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  ) : null;

// One finance record: the money prominent, plain status, details, and the
// buttons that are allowed right now.
export default function FinanceView({ kind, id }) {
  const cfg = FINANCE_KINDS[kind];
  const base = `/finance/${cfg.path}/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);

  const f = data ? financeOf(data, kind) : null;
  const status = f ? financeStatus(kind, f.status) : null;
  const config = Object.fromEntries(Object.entries(FINANCE_ACTIONS).filter(([k]) => (cfg.byStatus ? Object.values(cfg.byStatus).flat().includes(k) : false)));
  const keys = f ? pickActions(f.allowed, f.status, cfg.byStatus, config) : [];
  const editFields = cfg.editFields || cfg.fields;
  const canEdit = f && (cfg.editable === true || (Array.isArray(cfg.editable) && cfg.editable.includes(f.status || "draft")));

  const initial = f
    ? Object.fromEntries(
        Object.entries(toInitial(f.raw, editFields)).map(([k, v]) => {
          const field = editFields.find((x) => x.key === k);
          return [k, field?.type === "date" && v ? String(v).slice(0, 10) : v];
        })
      )
    : {};

  async function save(payload) {
    await apiFetch(base, { method: "PATCH", body: payload });
    setEditing(false);
    setMessage("Your changes have been saved.");
    await reload();
  }

  return (
    <main className="page page-wide">
      <Link href={`/finance/${kind}`} className="back-link">
        <span aria-hidden="true">←</span> All {cfg.title.toLowerCase()}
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

      {f && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{f.number}</h1>
            <p>
              <span className={`status status-${status.tone}`}>{status.label}</span>
            </p>
          </header>

          {status.next && (
            <div className="next-step">
              <strong>What happens next:</strong> {status.next}
            </div>
          )}

          <Alert kind="success">{message}</Alert>

          {(f.amount != null || f.unallocated != null || f.balance != null) && (
            <div className="stats">
              {f.amount != null && (
                <div className="stat stat-blue">
                  <span className="stat-number">{money(f.amount)}</span>
                  <span className="stat-label">{kind === "bills" ? "Total on the bill" : "Amount"}</span>
                </div>
              )}
              {f.balance != null && (
                <div className="stat stat-red">
                  <span className="stat-number">{money(f.balance)}</span>
                  <span className="stat-label">Still to pay</span>
                </div>
              )}
              {f.unallocated != null && cfg.alloc && (
                <div className="stat stat-red">
                  <span className="stat-number">{money(f.unallocated)}</span>
                  <span className="stat-label">Not yet allocated</span>
                </div>
              )}
            </div>
          )}

          {kind === "bills" && deliveryText(f.delivery) && (
            <div className={`next-step${f.delivery === "partly_delivered" ? " next-step-red" : ""}`}>
              <strong>Delivery:</strong> {deliveryText(f.delivery)}
            </div>
          )}

          {editing ? (
            <section className="card">
              <h2 className="card-title">Change the details</h2>
              {cfg.custom === "budget" ? (
                <BudgetForm initial={f} mode="edit" submitLabel="Save changes" savingLabel="Saving…" onSubmit={save} onCancel={() => setEditing(false)} />
              ) : (
                <RecordForm
                  fields={editFields}
                  initial={initial}
                  mode="edit"
                  submitLabel="Save changes"
                  savingLabel="Saving…"
                  onSubmit={save}
                  onCancel={() => setEditing(false)}
                />
              )}
            </section>
          ) : (
            <>
              <section className="card">
                <h2 className="card-title">Details</h2>
                <dl className="detail-list">
                  {row("Supplier", f.supplier)}
                  {row("Department", f.department)}
                  {row("Purchase order", f.order)}
                  {row("Finance period", f.period)}
                  {row(kind === "bills" ? "Invoice date" : "Date", f.date && shortDate(f.date))}
                  {row("Pay by", f.due && shortDate(f.due))}
                  {row("Ends on", f.endDate && shortDate(f.endDate))}
                  {row("Reference", f.reference)}
                  {row("About", f.description)}
                </dl>
                {f.lines.length > 0 && (
                  <>
                    <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
                      {kind === "budgets" ? "Amounts by category" : "Items on the bill"}
                    </h3>
                    <ul className="review-lines">
                      {f.lines.map((l) => (
                        <li key={l.id}>
                          <span className="result-label">{l.name}</span>
                          <span className="stock-qty">{money(l.revised ?? l.total)}</span>
                          {l.quantity != null && (
                            <span className="result-type">{`${l.quantity} × ${money(l.price)}`}</span>
                          )}
                          {l.original != null && l.revised !== l.original && <span className="result-type">{`Started at ${money(l.original)}`}</span>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {canEdit && (
                  <div>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setMessage("");
                        setEditing(true);
                      }}
                    >
                      Change details
                    </Button>
                  </div>
                )}
              </section>

              <ActionPanel
                keys={keys}
                config={config}
                base={base}
                subject={`${f.number}${f.amount != null ? ` (${money(f.amount)})` : ""}`}
                reload={reload}
                onDone={setMessage}
                statusWord={(s) => financeStatus(kind, s).label}
                permission="finance.manage"
              />

              {(cfg.alloc || cfg.refund) && (
                <AllocationPanel kind={kind} cfg={cfg} f={f} base={base} reload={reload} onDone={setMessage} />
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}