"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { useGet } from "@/lib/useGet";
import { useIdempotencyKey } from "@/lib/idempotency";
import { itemsOf } from "@/lib/org";
import { money } from "@/lib/format";
import { humanize, shortDate } from "@/lib/tasks";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const openPeriods = (data) => itemsOf(data || {}).filter((p) => p.status === "open").map((p) => ({ id: p.id, label: p.name }));
const blankLine = () => ({ description: "", category: "patient_services", quantity: "1", unit_price: "", tax_rate_id: "" });

export function InvoiceList() {
  const [query, setQuery] = useState(""); const [status, setStatus] = useState("");
  const endpoint = `/finance/invoices?limit=100${status ? `&status=${status}` : ""}${query ? `&q=${encodeURIComponent(query)}` : ""}`;
  const { data, loading, error, reload } = useGet(endpoint);
  const invoices = itemsOf(data || {});
  return <main className="page page-wide"><Link href="/finance" className="back-link">← Finance</Link>
    <header className="home-hello"><h1 className="page-title">Customer invoices</h1><p className="home-date">Bills sent to patients, insurers and organisations for services or supplies.</p></header>
    <div className="decision-buttons"><Link href="/finance/invoices/new" className="btn btn-primary">Create an invoice</Link><Link href="/finance/customers" className="btn btn-secondary">Customers and payers</Link></div>
    <section className="card"><div className="form-grid"><TextField label="Find an invoice" placeholder="Invoice number or customer" value={query} onChange={(e) => setQuery(e.target.value)} /><SelectField label="Status" placeholder="All statuses" options={["draft", "posted", "partially_paid", "paid"].map((s) => ({ id: s, label: humanize(s) }))} value={status} onChange={(e) => setStatus(e.target.value)} /></div>
      <Alert>{error}</Alert>{loading && <p className="card-text">Loading invoices…</p>}
      {!loading && invoices.length === 0 ? <p className="card-text">No invoices found. Try a different search or create an invoice.</p> : <div className="table-scroll"><table className="compare"><thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Status</th><th>Total</th><th>Still owed</th><th></th></tr></thead><tbody>{invoices.map((i) => <tr key={i.id}><td><strong>{i.invoice_no}</strong></td><td>{i.display_name || i.customer_name}</td><td>{shortDate(i.invoice_date)}</td><td>{humanize(i.status)}</td><td>{money(i.total)}</td><td>{money(i.outstanding)}</td><td><Link href={`/finance/invoices/${i.id}`}>Open</Link></td></tr>)}</tbody></table></div>}
      <Button variant="secondary" onClick={reload} disabled={loading}>Refresh</Button>
    </section></main>;
}

export function CreditNotes() {
  const { data, loading, error, reload } = useGet("/finance/credit-notes?limit=100");
  const [busy, setBusy] = useState(""); const [message, setMessage] = useState(""); const [problem, setProblem] = useState("");
  const rows = itemsOf(data || {});
  async function post(note) { setBusy(note.id); setProblem(""); setMessage(""); try { await apiFetch(`/finance/credit-notes/${note.id}/post`, { method: "POST" }); setMessage(`${note.credit_note_no} was posted and included in the accounts.`); await reload(); } catch (e) { setProblem(e.message); } finally { setBusy(""); } }
  return <main className="page page-wide"><Link href="/finance" className="back-link">← Finance</Link>
    <header className="home-hello"><h1 className="page-title">Customer credit notes</h1><p className="home-date">Reduce a customer invoice while keeping the original invoice and its history.</p></header>
    <div className="decision-buttons"><Link href="/finance/invoices" className="btn btn-secondary">Find an invoice</Link><Link href="/finance/customers" className="btn btn-secondary">Customers and statements</Link></div>
    <Alert kind="success">{message}</Alert><Alert>{error || problem}</Alert>
    <section className="card"><h2 className="card-title">Credit notes</h2>{loading && <p className="card-text">Loading credit notes…</p>}
      {!loading && rows.length === 0 ? <p className="card-text">No customer credit notes have been created yet. Open an invoice to create one.</p> : <div className="table-scroll"><table className="compare"><thead><tr><th>Credit note</th><th>Customer</th><th>Invoice</th><th>Date</th><th>Reason</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.credit_note_no}</strong></td><td>{row.customer_name}</td><td>{row.invoice_no}</td><td>{shortDate(row.credit_date)}</td><td>{row.reason}</td><td>{money(row.total)}</td><td>{humanize(row.status)}</td><td>{row.status === "draft" && <Button variant="secondary" loading={busy === row.id} loadingText="Posting…" onClick={() => post(row)}>Review and post</Button>}</td></tr>)}</tbody></table></div>}
    </section>
  </main>;
}

export function InvoiceForm() {
  const router = useRouter(); const customersData = useGet("/finance/customers?active=true"); const periodsData = useGet("/finance/periods"); const taxData = useGet("/finance/taxes/rates?active=true");
  const customers = itemsOf(customersData.data || {}).map((c) => ({ id: c.id, label: `${c.customer_code} — ${c.display_name}` }));
  const periods = openPeriods(periodsData.data); const taxes = itemsOf(taxData.data || {}).map((t) => ({ id: t.id, label: `${t.code} — ${t.name} (${t.rate_percent}%)` }));
  const [form, setForm] = useState({ invoice_no: "", customer_id: "", invoice_date: today(), due_date: today(), finance_period_id: "", description: "", department_id: "" });
  const [lines, setLines] = useState([blankLine()]); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const subtotal = lines.reduce((t, l) => t + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0), 0);
  const taxTotal = lines.reduce((t, l) => { const rate = itemsOf(taxData.data || {}).find((x) => String(x.id) === String(l.tax_rate_id)); const net = (Number(l.quantity) || 0) * (Number(l.unit_price) || 0); return t + Math.round(net * Number(rate?.rate_percent || 0)) / 100; }, 0);
  const invoiceTotal = subtotal + taxTotal;
  function dueDateFrom(invoiceDate, customerId = form.customer_id) { const customer = itemsOf(customersData.data || {}).find((x) => String(x.id) === String(customerId)); const due = new Date(`${invoiceDate}T12:00:00`); due.setDate(due.getDate() + Number(customer?.payment_terms_days || 0)); return `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`; }
  function chooseCustomer(customerId) { setForm({ ...form, customer_id: customerId, due_date: dueDateFrom(form.invoice_date, customerId) }); }
  async function submit(e) { e.preventDefault(); if (saving) return; if (form.due_date < form.invoice_date) return setError("The due date must be the invoice date or later.");
    if (lines.some((l) => !l.description.trim() || !(Number(l.quantity) > 0) || Number(l.unit_price) < 0)) return setError("Each line needs a description, a quantity above zero and a valid price.");
    setSaving(true); setError(""); try { const result = await apiFetch("/finance/invoices", { method: "POST", body: { ...form, department_id: form.department_id || null, lines: lines.map((l) => ({ ...l, quantity: Number(l.quantity), unit_price: Number(l.unit_price), tax_rate_id: l.tax_rate_id || null })) } }); router.push(`/finance/invoices/${result.id}`); }
    catch (err) { setError(err.message); setSaving(false); }
  }
  return <main className="page page-wide"><Link href="/finance/invoices" className="back-link">← Invoices</Link><header className="home-hello"><h1 className="page-title">Create an invoice</h1><p className="home-date">Add the payer and services. Check the totals before saving the draft.</p></header>
    {!customers.length && <div className="next-step next-step-red"><strong>Add a customer or payer first.</strong> <Link href="/finance/customers">Open customer records</Link>, then return here.</div>}
    {!periods.length && <div className="next-step next-step-red"><strong>No open finance period.</strong> An administrator must open the period for this invoice date.</div>}
    <form className="card form-stack" onSubmit={submit}><div className="form-grid"><TextField label="Invoice number" required value={form.invoice_no} onChange={(e) => setForm({ ...form, invoice_no: e.target.value })} />
      <SelectField label="Customer or payer" options={customers} value={form.customer_id} onChange={(e) => chooseCustomer(e.target.value)} />
      <TextField label="Invoice date" type="date" required value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value, due_date: dueDateFrom(e.target.value) })} />
      <TextField label="Payment due date" type="date" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
      <SelectField label="Finance period" options={periods} value={form.finance_period_id} onChange={(e) => setForm({ ...form, finance_period_id: e.target.value })} />
      <TextField label="Invoice summary" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      <h2 className="section-title">What are we charging for?</h2>{lines.map((line, i) => <div className="journal-line-card" key={i}><strong>Line {i + 1}</strong><div className="form-grid">
        <TextField label="Service or product" required value={line.description} onChange={(e) => setLines(lines.map((x, n) => n === i ? { ...x, description: e.target.value } : x))} />
        <SelectField label="Income category" options={[{ id: "patient_services", label: "Patient services" }, { id: "pharmacy_sales", label: "Pharmacy sales" }, { id: "laboratory", label: "Laboratory" }, { id: "ward_services", label: "Ward services" }, { id: "grants", label: "Grants" }, { id: "general", label: "Other income" }]} value={line.category} onChange={(e) => setLines(lines.map((x, n) => n === i ? { ...x, category: e.target.value } : x))} />
        <TextField label="Quantity" type="number" min="0.001" step="0.001" value={line.quantity} onChange={(e) => setLines(lines.map((x, n) => n === i ? { ...x, quantity: e.target.value } : x))} />
        <TextField label="Price per item (₦)" type="number" min="0" step="0.01" value={line.unit_price} onChange={(e) => setLines(lines.map((x, n) => n === i ? { ...x, unit_price: e.target.value } : x))} />
        <SelectField label="Tax rate" placeholder="No tax" options={taxes} value={line.tax_rate_id} onChange={(e) => setLines(lines.map((x, n) => n === i ? { ...x, tax_rate_id: e.target.value } : x))} />
      </div>{lines.length > 1 && <Button variant="secondary" onClick={() => setLines(lines.filter((_, n) => n !== i))}>Remove line</Button>}</div>)}
      <Button variant="secondary" onClick={() => setLines([...lines, blankLine()])}>Add another line</Button>
      <div className="next-step"><strong>Check invoice total:</strong> Subtotal {money(subtotal)} · Tax {money(taxTotal)} · <strong>Total {money(invoiceTotal)}</strong></div>
      <Alert>{error || customersData.error || periodsData.error || taxData.error}</Alert><div className="decision-buttons"><Button type="submit" loading={saving} loadingText="Saving…" disabled={!periods.length}>Save invoice draft</Button><Link href="/finance/invoices" className="btn btn-secondary">Cancel</Link></div>
    </form></main>;
}

export function InvoiceDetail({ invoiceId }) {
  const { data, loading, error, reload } = useGet(`/finance/invoices/${invoiceId}`); const [problem, setProblem] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false); const [amount, setAmount] = useState(""); const [receiptId, setReceiptId] = useState(""); const keyFor = useIdempotencyKey();
  const receiptsData = useGet("/finance/cash-receipts?limit=100"); const receipts = itemsOf(receiptsData.data || {}).filter((r) => r.status === "recorded" || r.status === "posted").map((r) => ({ id: r.id, label: `${r.receipt_reference} · ${money(r.amount)} · ${shortDate(r.received_at)}` }));
  const periodsData = useGet("/finance/periods"); const [showCredit, setShowCredit] = useState(false); const [creditDraft, setCreditDraft] = useState(null);
  const [credit, setCredit] = useState({ credit_note_no: "", credit_date: today(), finance_period_id: "", reason: "", net_amount: "", tax_amount: "0" });
  async function post() { setBusy(true); setProblem(""); try { await apiFetch(`/finance/invoices/${invoiceId}/post`, { method: "POST" }); setMessage("Invoice posted and included in the accounts."); await reload(); } catch (e) { setProblem(e.message); } finally { setBusy(false); } }
  async function allocate(e) { e.preventDefault(); if (!(Number(amount) > 0) || !receiptId) return setProblem("Choose a receipt and enter an amount above zero."); setBusy(true); setProblem(""); try { const body = { invoice_id: invoiceId, amount: Number(amount) }; await apiFetch(`/finance/receipts/${receiptId}/invoice-allocations`, { method: "POST", body, headers: { "Idempotency-Key": keyFor(JSON.stringify({ receiptId, ...body })) } }); setMessage("Receipt applied to this invoice."); setAmount(""); await reload(); } catch (e) { setProblem(e.message); } finally { setBusy(false); } }
  async function createCredit(e) { e.preventDefault(); setBusy(true); setProblem(""); try { const created = await apiFetch("/finance/credit-notes", { method: "POST", body: { ...credit, customer_id: data.customer_id, invoice_id: invoiceId, net_amount: Number(credit.net_amount), tax_amount: Number(credit.tax_amount || 0) } }); setCreditDraft(created); setShowCredit(false); setMessage("Credit note saved as a draft. Review and post it to update the accounts."); } catch (e) { setProblem(e.message); } finally { setBusy(false); } }
  async function postCredit() { setBusy(true); setProblem(""); try { await apiFetch(`/finance/credit-notes/${creditDraft.id}/post`, { method: "POST" }); setCreditDraft(null); setMessage("Credit note posted. Invoice balances and the accounting journal are updated."); await reload(); } catch (e) { setProblem(e.message); } finally { setBusy(false); } }
  if (loading && !data) return <main className="page"><div className="skeleton" /></main>;
  return <main className="page page-wide"><Link href="/finance/invoices" className="back-link">← Invoices</Link><Alert>{error || problem || receiptsData.error}</Alert>{data && <>
    <header className="home-hello"><h1 className="page-title">{data.invoice_no}</h1><p><span className={`status status-${data.status === "paid" ? "plain" : data.status === "draft" ? "red" : "blue"}`}>{humanize(data.status)}</span></p><p className="home-date">{data.customer_name} · Due {shortDate(data.due_date)}</p></header>
    <div className="stats"><div className="stat stat-blue"><span className="stat-number">{money(data.total)}</span><span className="stat-label">Invoice total</span></div><div className="stat stat-red"><span className="stat-number">{money(data.outstanding)}</span><span className="stat-label">Still owed</span></div><div className="stat stat-blue"><span className="stat-number">{money(data.paid_amount)}</span><span className="stat-label">Paid so far</span></div></div>
    <section className="card"><h2 className="card-title">Invoice lines</h2><p className="card-text">{data.description}</p><div className="table-scroll"><table className="compare"><thead><tr><th>Service or item</th><th>Quantity</th><th>Price</th><th>Tax</th><th>Total</th></tr></thead><tbody>{(data.lines || []).map((l) => <tr key={l.id}><td>{l.description}</td><td>{l.quantity}</td><td>{money(l.unit_price)}</td><td>{money(l.tax_amount)}</td><td><strong>{money(l.line_total)}</strong></td></tr>)}</tbody><tfoot><tr><th colSpan="3">Total</th><th>{money(data.tax_total)}</th><th>{money(data.total)}</th></tr></tfoot></table></div><dl className="detail-list"><div><dt>Invoice date</dt><dd>{shortDate(data.invoice_date)}</dd></div><div><dt>Finance period</dt><dd>{data.period_name}</dd></div><div><dt>Journal reference</dt><dd>{data.journal_entry_id ? <Link href={`/finance/journals/${data.journal_entry_id}`}>View accounting entry</Link> : "Not posted"}</dd></div></dl>
      {data.status === "draft" && <div className="next-step"><strong>Review before posting:</strong> check the payer, invoice lines, tax and total. Posting creates the accounting entry and locks these details.<div style={{ marginTop: ".8rem" }}><Button onClick={post} loading={busy} loadingText="Posting…">Post invoice</Button></div></div>}
    </section>
    {data.status !== "draft" && data.outstanding > 0 && <section className="card"><h2 className="card-title">Apply a payment</h2><p className="card-text">Choose a receipt already recorded in Finance. The system checks that it belongs to this customer and does not exceed either balance.</p><form className="form-stack" onSubmit={allocate}><SelectField label="Receipt" options={receipts} value={receiptId} onChange={(e) => setReceiptId(e.target.value)} /><TextField label="Amount to apply (₦)" type="number" min="0.01" step="0.01" max={data.outstanding} value={amount} onChange={(e) => setAmount(e.target.value)} /><Button type="submit" loading={busy} loadingText="Applying…" disabled={!receipts.length}>Apply receipt</Button></form></section>}
    {data.status !== "draft" && <section className="card"><h2 className="card-title">Customer credit note</h2><p className="card-text">Use this when an invoice needs to be reduced, for example after a billing correction or a returned item.</p>
      {creditDraft ? <div className="review-box"><p className="card-text"><strong>{creditDraft.credit_note_no}</strong> · Draft · {money(creditDraft.total)}</p><p className="card-text">Posting creates a journal and preserves the original invoice history.</p><div className="decision-buttons"><Button onClick={postCredit} loading={busy} loadingText="Posting…">Post credit note</Button><Button variant="secondary" onClick={() => setCreditDraft(null)}>Keep as draft</Button></div></div> : !showCredit ? <Button variant="secondary" onClick={() => setShowCredit(true)}>Create a credit note</Button> : <form className="form-stack" onSubmit={createCredit}><div className="form-grid"><TextField label="Credit note number" required value={credit.credit_note_no} onChange={(e) => setCredit({ ...credit, credit_note_no: e.target.value })} /><TextField label="Credit date" type="date" required value={credit.credit_date} onChange={(e) => setCredit({ ...credit, credit_date: e.target.value })} /><SelectField label="Open finance period" options={openPeriods(periodsData.data)} value={credit.finance_period_id} onChange={(e) => setCredit({ ...credit, finance_period_id: e.target.value })} /><TextField label="Amount before tax (₦)" type="number" min="0.01" step="0.01" required max={data.subtotal} value={credit.net_amount} onChange={(e) => setCredit({ ...credit, net_amount: e.target.value })} /><TextField label="Tax to reverse (₦)" type="number" min="0" step="0.01" value={credit.tax_amount} onChange={(e) => setCredit({ ...credit, tax_amount: e.target.value })} /></div><TextArea label="Reason for the credit" value={credit.reason} onChange={(e) => setCredit({ ...credit, reason: e.target.value })} /><Alert>{periodsData.error}</Alert><div className="decision-buttons"><Button type="submit" loading={busy} loadingText="Saving…" disabled={!credit.finance_period_id}>Save credit note draft</Button><Button variant="secondary" onClick={() => setShowCredit(false)}>Cancel</Button></div></form>}
    </section>}
    <Alert kind="success">{message}</Alert>
  </>}</main>;
}

export function Customers() {
  const { data, loading, error, reload } = useGet("/finance/customers?limit=100"); const [show, setShow] = useState(false); const [selected, setSelected] = useState(""); const [statement, setStatement] = useState(null); const [message, setMessage] = useState(""); const [problem, setProblem] = useState(""); const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ customer_code: "", display_name: "", customer_type: "insurer", tax_id: "", email: "", phone: "", billing_address: "", payment_terms_days: 0 });
  const customers = itemsOf(data || {});
  async function create(e) { e.preventDefault(); setSaving(true); setProblem(""); try { await apiFetch("/finance/customers", { method: "POST", body: { ...form, payment_terms_days: Number(form.payment_terms_days), tax_id: form.tax_id || null, email: form.email || null, phone: form.phone || null, billing_address: form.billing_address || null } }); setMessage("Customer added."); setShow(false); await reload(); } catch (err) { setProblem(err.message); } finally { setSaving(false); } }
  async function openStatement(id) { setSelected(id); setStatement(null); setProblem(""); try { setStatement(await apiFetch(`/finance/customers/${id}/statement`)); } catch (err) { setProblem(err.message); } }
  return <main className="page page-wide"><Link href="/finance" className="back-link">← Finance</Link><header className="home-hello"><h1 className="page-title">Customers and payers</h1><p className="home-date">Keep patient, insurer and organisation billing details in one place.</p></header>
    <div className="decision-buttons"><Button onClick={() => setShow((v) => !v)}>{show ? "Close form" : "Add a customer"}</Button><Link href="/finance/invoices" className="btn btn-secondary">View invoices</Link></div><Alert kind="success">{message}</Alert><Alert>{error || problem}</Alert>
    {show && <form className="card form-stack" onSubmit={create}><h2 className="card-title">New customer or payer</h2><div className="form-grid"><TextField label="Customer code" required value={form.customer_code} onChange={(e) => setForm({ ...form, customer_code: e.target.value })} /><TextField label="Name" required value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /><SelectField label="Type" options={["patient", "insurer", "organisation", "department", "other"].map((x) => ({ id: x, label: humanize(x) }))} value={form.customer_type} onChange={(e) => setForm({ ...form, customer_type: e.target.value })} /><TextField label="Tax ID" value={form.tax_id} onChange={(e) => setForm({ ...form, tax_id: e.target.value })} /><TextField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /><TextField label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /><TextField label="Payment terms (days)" type="number" min="0" max="365" value={form.payment_terms_days} onChange={(e) => setForm({ ...form, payment_terms_days: e.target.value })} /></div><TextArea label="Billing address" value={form.billing_address} onChange={(e) => setForm({ ...form, billing_address: e.target.value })} /><div className="decision-buttons"><Button type="submit" loading={saving} loadingText="Saving…">Save customer</Button><Button variant="secondary" onClick={() => setShow(false)}>Cancel</Button></div></form>}
    <section className="card"><h2 className="card-title">Customer list</h2>{loading && <p className="card-text">Loading customers…</p>}{!loading && !customers.length ? <p className="card-text">No customers have been added yet.</p> : <div className="table-scroll"><table className="compare"><thead><tr><th>Code</th><th>Name</th><th>Type</th><th>Payment terms</th><th>Status</th><th></th></tr></thead><tbody>{customers.map((c) => <tr key={c.id}><td>{c.customer_code}</td><td><strong>{c.display_name}</strong></td><td>{humanize(c.customer_type)}</td><td>{c.payment_terms_days} days</td><td>{c.is_active ? "Active" : "Inactive"}</td><td><Button variant="secondary" onClick={() => openStatement(c.id)}>Statement</Button></td></tr>)}</tbody></table></div>}</section>
    {statement && selected && <section className="card"><h2 className="card-title">Statement · {statement.customer.display_name}</h2><div className="table-scroll"><table className="compare"><thead><tr><th>Date</th><th>Type</th><th>Reference</th><th>Debit</th><th>Credit</th><th>Balance</th></tr></thead><tbody>{statement.items.map((r, i) => <tr key={`${r.reference}-${i}`}><td>{shortDate(r.activity_date)}</td><td>{humanize(r.activity_type)}</td><td>{r.reference}</td><td>{money(r.debit)}</td><td>{money(r.credit)}</td><td><strong>{money(r.balance)}</strong></td></tr>)}</tbody></table></div></section>}
  </main>;
}
