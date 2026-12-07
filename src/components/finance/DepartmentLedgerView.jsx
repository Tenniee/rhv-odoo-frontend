"use client";

import Link from "next/link";
import { useState } from "react";
import { useGet } from "@/lib/useGet";
import { itemsOf } from "@/lib/org";
import { money } from "@/lib/format";
import { humanize, shortDate } from "@/lib/tasks";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

export default function DepartmentLedgerView() {
  const setup = useGet("/finance/accounting/setup");
  const [departmentId, setDepartmentId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [offset, setOffset] = useState(0);
  const [request, setRequest] = useState(null);
  const [error, setError] = useState("");
  const endpoint = request
    ? `/finance/reports/department-ledger/${request.department}?${request.query ? `${request.query}&` : ""}limit=200&offset=${offset}`
    : null;
  const report = useGet(endpoint);

  async function showReport(event) {
    event.preventDefault();
    if (!departmentId) return setError("Choose a department first.");
    if (from && to && from > to) return setError("The start date must be on or before the end date.");
    const params = new URLSearchParams();
    if (from) params.set("date_from", from);
    if (to) params.set("date_to", to);
    setError("");
    setOffset(0);
    setRequest({ department: departmentId, query: params.toString() });
  }

  const items = report.data?.items || [];
  const totals = report.data?.account_totals || [];
  return <main className="page page-wide">
    <Link href="/finance/reports" className="back-link">← Reports</Link>
    <header className="home-hello"><h1 className="page-title">Department activity</h1>
      <p className="home-date">Trace posted accounting entries for a department and open each journal for its source details.</p></header>
    <section className="card">
      <form className="form-grid" onSubmit={showReport}>
        <SelectField label="Department" required placeholder="Choose a department" options={itemsOf(setup.data?.departments).map((d) => ({ id: d.id, label: `${d.code} — ${d.name}` }))} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} />
        <TextField label="From date" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <TextField label="To date" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <Button type="submit" loading={report.loading} loadingText="Loading activity…">Show department activity</Button>
      </form>
      <Alert>{error || setup.error || report.error}</Alert>
    </section>
    {report.data && <>
      <section className="card"><h2 className="card-title">{report.data.department.code} — {report.data.department.name}</h2>
        <p className="card-text">{items.length} posted journal lines{from || to ? ` · ${from || "Beginning"} to ${to || "Today"}` : " · All dates"}</p>
        {totals.length > 0 ? <div className="table-scroll"><table className="compare"><thead><tr><th>Account</th><th>Debits</th><th>Credits</th></tr></thead><tbody>
          {totals.map((t) => <tr key={t.account_id}><td><strong>{t.account_code}</strong> — {t.account_name}</td><td>{money(t.total_debit)}</td><td>{money(t.total_credit)}</td></tr>)}
        </tbody></table></div> : <p className="card-text">No posted entries have been assigned to this department for those dates.</p>}
      </section>
      {items.length > 0 && <section className="card"><h2 className="card-title">Journal activity</h2><div className="table-scroll"><table className="compare"><thead><tr><th>Date</th><th>Reference</th><th>Account</th><th>What happened</th><th>Partner</th><th>Debit</th><th>Credit</th><th>Running balance</th></tr></thead><tbody>
        {items.map((line) => <tr key={line.line_id}><td>{shortDate(line.entry_date)}</td><td><Link href={`/finance/journals/${line.entry_id}`}>{line.reference}</Link></td>
          <td><strong>{line.account_code}</strong> — {line.account_name}</td><td>{line.description || line.entry_description}
            {Object.entries(line.analytic_distribution || {}).map(([dimension, shares]) => <div key={dimension} className="field-hint">{humanize(dimension)}: {shares.map((s) => `${s.name} (${s.percentage}%)`).join(", ")}</div>)}</td>
          <td>{line.partner_name || "—"}</td><td>{line.debit ? money(line.debit) : "—"}</td><td>{line.credit ? money(line.credit) : "—"}</td><td>{money(line.running_balance)}</td></tr>)}
      </tbody></table></div><div className="decision-buttons" style={{ justifyContent: "space-between", alignItems: "center" }}><span className="field-hint">Showing entries {offset + 1}–{offset + items.length}</span><div className="decision-buttons"><Button type="button" variant="secondary" disabled={offset === 0 || report.loading} onClick={() => setOffset((value) => Math.max(0, value - 200))}>Previous</Button><Button type="button" variant="secondary" disabled={items.length < 200 || report.loading} onClick={() => setOffset((value) => value + 200)}>Next</Button></div></div></section>}
    </>}
  </main>;
}
