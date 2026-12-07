"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useGet } from "@/lib/useGet";
import { itemsOf } from "@/lib/org";
import { money } from "@/lib/format";
import { humanize, shortDate } from "@/lib/tasks";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const activeOpen = (data) => itemsOf(data || {}).filter((x) => x.status === "open");

export function JournalList() {
  const { data, loading, error, reload } = useGet("/finance/journals?limit=100");
  const [status, setStatus] = useState("");
  const journals = itemsOf(data || {}).filter((j) => !status || j.status === status);
  return <main className="page page-wide"><Link href="/finance" className="back-link">← Finance</Link>
    <header className="home-hello"><h1 className="page-title">Journal entries</h1><p className="home-date">A dated record of how each transaction affects the accounts.</p></header>
    <div className="next-step">Automatic entries appear here after an approved finance or stock transaction. Use a manual journal for a reviewed correction or opening balance.</div>
    <div className="decision-buttons"><Link className="btn btn-primary" href="/finance/journals/new">Create journal entry</Link><Link className="btn btn-secondary" href="/finance/reports/trial-balance">View trial balance</Link></div>
    <section className="card"><SelectField label="Show entries" placeholder="All entries" options={["draft", "posted", "reversed"].map((s) => ({ id: s, label: humanize(s) }))} value={status} onChange={(e) => setStatus(e.target.value)} />
      <Alert>{error}</Alert>{loading && <p className="card-text">Loading journal entries…</p>}
      {!loading && !journals.length ? <p className="card-text">No journal entries found for this status.</p> : <div className="table-scroll"><table className="compare"><thead><tr><th>Date</th><th>Reference</th><th>Description</th><th>Status</th><th>Debit</th><th>Credit</th><th></th></tr></thead><tbody>
        {journals.map((j) => <tr key={j.id}><td>{shortDate(j.entry_date)}</td><td><strong>{j.reference}</strong></td><td>{j.description}</td><td>{humanize(j.status)}</td><td>{money(j.total_debit)}</td><td>{money(j.total_credit)}</td><td><Link href={`/finance/journals/${j.id}`}>Open</Link></td></tr>)}
      </tbody></table></div>}
      <Button variant="secondary" onClick={reload} disabled={loading}>Refresh</Button>
    </section>
  </main>;
}

export function JournalForm({ entryId = null }) {
  const router = useRouter();
  const draftData = useGet(entryId ? `/finance/journals/${entryId}` : null);
  const accountsData = useGet("/finance/accounts?active=true");
  const periodsData = useGet("/finance/periods");
  const setupData = useGet("/finance/accounting/setup");
  const customersData = useGet("/finance/customers?active=true&limit=200");
  const suppliersData = useGet("/suppliers?limit=100");
  const accounts = itemsOf(accountsData.data || {}).filter((a) => a.is_active !== false && a.posting_allowed !== false).map((a) => ({ id: a.id, label: `${a.code} — ${a.name}` }));
  const periods = activeOpen(periodsData.data).map((p) => ({ id: p.id, label: `${p.name} (${shortDate(p.starts_on)}–${shortDate(p.ends_on)})` }));
  const departments = itemsOf(setupData.data?.departments).map((d) => ({ id: d.id, label: `${d.code} — ${d.name}` }));
  const analyticValues = itemsOf(setupData.data?.analytic_accounts).filter((a) => a.dimension_key === "patient_type").map((a) => ({ id: a.id, label: a.name }));
  const [form, setForm] = useState({ reference: "", description: "", entry_date: today(), finance_period_id: "" });
  const [source, setSource] = useState({ source_type: "", source_id: "" });
  const [loadedId, setLoadedId] = useState("");
  const [lines, setLines] = useState([{ account_id: "", description: "", debit: "", credit: "", department_id: "", partner_type: "", partner_id: "", analytic_account_id: "" }, { account_id: "", description: "", debit: "", credit: "", department_id: "", partner_type: "", partner_id: "", analytic_account_id: "" }]);
  const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  useEffect(() => {
    const entry = draftData.data;
    if (!entry || entry.status !== "draft" || loadedId === entry.id) return;
    setForm({ reference: entry.reference, description: entry.description, entry_date: String(entry.entry_date).slice(0, 10), finance_period_id: entry.finance_period_id });
    setSource({ source_type: entry.source_type || "", source_id: entry.source_id || "" });
    setLines(entry.lines.map((l) => ({ account_id: l.account_id, description: l.description || "", debit: l.debit ? String(l.debit) : "", credit: l.credit ? String(l.credit) : "", department_id: l.department_id || "", partner_type: l.partner_type || "", partner_id: l.partner_id || "", analytic_account_id: l.analytic_distribution?.patient_type?.[0]?.analytic_account_id || "" })));
    setLoadedId(entry.id);
  }, [draftData.data, loadedId]);
  const debit = lines.reduce((n, l) => n + (Number(l.debit) || 0), 0); const credit = lines.reduce((n, l) => n + (Number(l.credit) || 0), 0);
  const balanced = debit > 0 && Math.abs(debit - credit) < 0.005;
  function editLine(i, key, value) { setLines((old) => old.map((line, n) => n === i ? { ...line, [key]: value, ...(key === "debit" && Number(value) ? { credit: "" } : {}), ...(key === "credit" && Number(value) ? { debit: "" } : {}) } : line)); }
  async function submit(e) {
    e.preventDefault(); if (saving) return;
    if (!balanced) return setError("The debit and credit totals must match before this journal can be saved.");
    if (lines.some((l) => !l.account_id || (!(Number(l.debit) > 0) && !(Number(l.credit) > 0)))) return setError("Each line needs an account and one debit or credit amount.");
    if (Boolean(source.source_type.trim()) !== Boolean(source.source_id.trim())) return setError("To link a transaction, enter both its type and its ID.");
    setSaving(true); setError("");
    try { const body = { ...form, source_type: source.source_type.trim() || null, source_id: source.source_id.trim() || null, lines: lines.map((l) => ({ account_id: l.account_id, description: l.description.trim() || form.description.trim(), debit: Number(l.debit || 0), credit: Number(l.credit || 0), department_id: l.department_id || null, partner_type: l.partner_type || null, partner_id: l.partner_id || null, analytic_distribution: l.analytic_account_id ? { patient_type: [{ analytic_account_id: l.analytic_account_id, percentage: 100 }] } : {} })) }; const result = await apiFetch(entryId ? `/finance/journals/${entryId}` : "/finance/journals", { method: entryId ? "PATCH" : "POST", body }); router.push(`/finance/journals/${entryId || result.id}`); }
    catch (err) { setError(err.message); setSaving(false); }
  }
  if (entryId && draftData.loading && !draftData.data) return <main className="page"><div className="skeleton" /></main>;
  if (entryId && draftData.data?.status !== "draft") return <main className="page page-wide"><Link href={`/finance/journals/${entryId}`} className="back-link">← Journal entry</Link><section className="card"><h1 className="card-title">This journal can no longer be edited</h1><p className="card-text">Only draft journals can be changed.</p></section></main>;
  return <main className="page page-wide"><Link href={entryId ? `/finance/journals/${entryId}` : "/finance/journals"} className="back-link">← {entryId ? "Journal entry" : "Journal entries"}</Link><header className="home-hello"><h1 className="page-title">{entryId ? "Edit draft journal" : "Create journal entry"}</h1><p className="home-date">Enter both sides of the transaction. Debits and credits must balance.</p></header>
    {!accounts.length && <div className="next-step next-step-red"><strong>No posting accounts are available.</strong> Add or activate accounts in the <Link href="/finance/accounts">chart of accounts</Link> first.</div>}
    {!periods.length && <div className="next-step next-step-red"><strong>No open finance period.</strong> An administrator must open the period for this entry date.</div>}
    <form className="card form-stack" onSubmit={submit}>
      <div className="form-grid"><TextField label="Journal reference" required value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
        <TextField label="What is this entry for?" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <TextField label="Entry date" type="date" required value={form.entry_date} onChange={(e) => setForm({ ...form, entry_date: e.target.value })} />
        <SelectField label="Finance period" options={periods} value={form.finance_period_id} onChange={(e) => setForm({ ...form, finance_period_id: e.target.value })} /></div>
      <div className="section-heading"><h2 className="section-title">Journal lines</h2><Button variant="secondary" onClick={() => setLines([...lines, { account_id: "", description: "", debit: "", credit: "" }])}>Add a line</Button></div>
      <details className="journal-source"><summary>Link this journal to a transaction (advanced)</summary><p className="field-hint">Use this only when resolving an accounting exception. Copy the transaction type and ID exactly as shown on that exception.</p><div className="form-grid"><TextField label="Transaction type" value={source.source_type} onChange={(e) => setSource({ ...source, source_type: e.target.value })} /><TextField label="Transaction ID" value={source.source_id} onChange={(e) => setSource({ ...source, source_id: e.target.value })} /></div></details>
      {lines.map((line, i) => <div className="journal-line-card" key={i}><strong>Line {i + 1}</strong><div className="form-grid">
        <SelectField label="Account" options={accounts} value={line.account_id} onChange={(e) => editLine(i, "account_id", e.target.value)} />
        <TextField label="Line description" value={line.description} onChange={(e) => editLine(i, "description", e.target.value)} />
        <TextField label="Debit (₦)" type="number" min="0" step="0.01" value={line.debit} onChange={(e) => editLine(i, "debit", e.target.value)} />
        <TextField label="Credit (₦)" type="number" min="0" step="0.01" value={line.credit} onChange={(e) => editLine(i, "credit", e.target.value)} />
        <SelectField label="Department" placeholder="No department" options={departments} value={line.department_id} onChange={(e) => editLine(i, "department_id", e.target.value)} />
        <SelectField label="Partner type" placeholder="No partner" options={[{ id: "customer", label: "Customer" }, { id: "supplier", label: "Supplier" }]} value={line.partner_type} onChange={(e) => setLines((old) => old.map((x, n) => n === i ? { ...x, partner_type: e.target.value, partner_id: "" } : x))} />
        {line.partner_type && <SelectField label="Partner" placeholder="Choose a partner" options={line.partner_type === "customer" ? itemsOf(customersData.data).map((p) => ({ id: p.id, label: `${p.customer_code} — ${p.display_name}` })) : itemsOf(suppliersData.data).map((p) => ({ id: p.id, label: `${p.code} — ${p.name}` }))} value={line.partner_id} onChange={(e) => editLine(i, "partner_id", e.target.value)} />}
        <SelectField label="Patient type" placeholder="No patient type tag" options={analyticValues} value={line.analytic_account_id} onChange={(e) => editLine(i, "analytic_account_id", e.target.value)} />
      </div>{lines.length > 2 && <Button variant="secondary" onClick={() => setLines(lines.filter((_, n) => n !== i))}>Remove line</Button>}</div>)}
      <div className={`next-step${balanced ? "" : " next-step-red"}`}><strong>{balanced ? "Balanced" : "Not balanced yet"}</strong> · Debits {money(debit)} · Credits {money(credit)}</div>
      <Alert>{error || draftData.error || accountsData.error || periodsData.error}</Alert><div className="decision-buttons"><Button type="submit" loading={saving} loadingText="Saving…" disabled={!balanced || !periods.length}>{entryId ? "Save journal changes" : "Save draft journal"}</Button><Link href={entryId ? `/finance/journals/${entryId}` : "/finance/journals"} className="btn btn-secondary">Cancel</Link></div>
    </form></main>;
}

export function JournalDetail({ entryId }) {
  const { data, loading, error, reload } = useGet(`/finance/journals/${entryId}`);
  const periodsData = useGet("/finance/periods");
  const [message, setMessage] = useState(""); const [problem, setProblem] = useState(""); const [saving, setSaving] = useState(false); const [reverse, setReverse] = useState(false);
  const [form, setForm] = useState({ reference: "", description: "Correction or reversal", entry_date: today(), finance_period_id: "" });
  const openPeriods = activeOpen(periodsData.data).map((p) => ({ id: p.id, label: p.name }));
  async function post() { setSaving(true); setProblem(""); try { await apiFetch(`/finance/journals/${entryId}/post`, { method: "POST" }); setMessage("Journal posted. It is now part of the reports."); await reload(); } catch (e) { setProblem(e.message); } finally { setSaving(false); } }
  async function reverseJournal(e) { e.preventDefault(); setSaving(true); setProblem(""); try { await apiFetch(`/finance/journals/${entryId}/reverse`, { method: "POST", body: form }); setMessage("Reversal created. The original journal remains in the history."); setReverse(false); await reload(); } catch (e) { setProblem(e.message); } finally { setSaving(false); } }
  if (loading && !data) return <main className="page"><div className="skeleton" /></main>;
  const lines = data?.lines || [];
  return <main className="page page-wide"><Link href="/finance/journals" className="back-link">← Journal entries</Link><Alert>{error || problem || periodsData.error}</Alert>{data && <>
    <header className="home-hello"><h1 className="page-title">{data.reference}</h1><p><span className={`status status-${data.status === "posted" ? "plain" : "blue"}`}>{humanize(data.status)}</span></p><p className="home-date">{data.description}</p></header>
    <div className="stats"><div className="stat stat-blue"><span className="stat-number">{money(data.total_debit)}</span><span className="stat-label">Total debits</span></div><div className="stat stat-blue"><span className="stat-number">{money(data.total_credit)}</span><span className="stat-label">Total credits</span></div></div>
    <section className="card"><h2 className="card-title">Entry details</h2><dl className="detail-list"><div><dt>Date</dt><dd>{shortDate(data.entry_date)}</dd></div><div><dt>Finance period</dt><dd>{data.period_name}</dd></div><div><dt>Source</dt><dd>{data.source_type ? `${humanize(data.source_type)} · ${data.source_id}` : "Manual entry"}</dd></div><div><dt>Posted</dt><dd>{data.posted_at ? shortDate(data.posted_at) : "Not posted"}</dd></div></dl>
      <div className="table-scroll"><table className="compare"><thead><tr><th>Account</th><th>Line description</th><th>Department</th><th>Partner</th><th>Analytic details</th><th>Debit</th><th>Credit</th></tr></thead><tbody>{lines.map((l) => <tr key={l.id}><td><strong>{l.account_code} — {l.account_name}</strong></td><td>{l.description}</td><td>{l.department_name || "—"}</td><td>{l.partner_name ? `${humanize(l.partner_type)} · ${l.partner_name}` : "—"}</td><td>{Object.entries(l.analytic_distribution || {}).map(([dimension, shares]) => <div key={dimension}>{humanize(dimension)}: {shares.map((share) => `${share.name} (${share.percentage}%)`).join(", ")}</div>)}</td><td>{l.debit ? money(l.debit) : "—"}</td><td>{l.credit ? money(l.credit) : "—"}</td></tr>)}</tbody><tfoot><tr><th colSpan="5">Total</th><th>{money(data.total_debit)}</th><th>{money(data.total_credit)}</th></tr></tfoot></table></div>
    </section>
    {data.status === "draft" && <section className="card"><h2 className="card-title">Review this draft</h2><p className="card-text">Check the accounts and totals. You can still change a draft. Posting makes it part of the official reports; later corrections use a reversal.</p><div className="decision-buttons"><Link className="btn btn-secondary" href={`/finance/journals/${entryId}/edit`}>Edit draft</Link><Button onClick={post} loading={saving} loadingText="Posting…">Post journal</Button></div></section>}
    {data.status === "posted" && !data.reversal_of_id && <section className="card"><h2 className="card-title">Correct this journal</h2><p className="card-text">A posted journal cannot be edited. Create an equal and opposite entry, with a reason, to correct it.</p>{!reverse ? <Button variant="secondary" onClick={() => setReverse(true)}>Start a reversal</Button> : <form className="form-stack" onSubmit={reverseJournal}><div className="form-grid"><TextField label="Reversal reference" required value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /><TextField label="Reason for reversal" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /><TextField label="Reversal date" type="date" required value={form.entry_date} onChange={(e) => setForm({ ...form, entry_date: e.target.value })} /><SelectField label="Open finance period" options={openPeriods} value={form.finance_period_id} onChange={(e) => setForm({ ...form, finance_period_id: e.target.value })} /></div><Alert>{problem}</Alert><div className="decision-buttons"><Button type="submit" loading={saving} loadingText="Creating reversal…" disabled={!form.finance_period_id}>Create reversal</Button><Button variant="secondary" onClick={() => setReverse(false)}>Cancel</Button></div></form>}</section>}
    <Alert kind="success">{message}</Alert>
  </>}</main>;
}
