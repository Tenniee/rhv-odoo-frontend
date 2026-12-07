// frontend/src/components/finance/ReportView.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { money } from "@/lib/format";
import { itemsOf } from "@/lib/org";
import { humanize, shortDate } from "@/lib/tasks";
import { useOptions } from "@/lib/useOptions";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

const isMoney = (k) => /amount|total|balance|owed|payable|revenue|expense|spend|spent|budget|value|cost|price|paid|used|remaining|outstanding/i.test(k) && !/count|number|percent/i.test(k);
const isDate = (k, v) => /date|_at$/.test(k) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v);

function show(k, v) {
  if (v == null || v === "") return "–";
  if (typeof v === "number") return isMoney(k) ? money(v) : String(v);
  if (isDate(k, v)) return shortDate(v);
  if (typeof v === "object") return v.name || v.full_name || "–";
  return String(v);
}

// A report with simple filters (dates, department, supplier, store) and a table.
// Column names come from the data itself, so nothing needs configuring.
export default function ReportView({ report, base = "/finance/reports", backLabel = "Reports" }) {
  const f = report.filters;
  const departments = useOptions(f.includes("department") ? "/departments" : null);
  const suppliers = useOptions(f.includes("supplier") ? "/suppliers" : null);
  const locations = useOptions(f.includes("location") ? "/locations" : null);
  const accountData = useGet(f.includes("account") ? "/finance/accounts?active=true" : null);
  const accountOptions = itemsOf(accountData.data || {}).map((a) => ({ id: a.id, label: `${a.code} — ${a.name}` }));

  const [filters, setFilters] = useState({ from: `${new Date().getFullYear()}-01-01`, to: (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })(), account: "", department: "", supplier: "", location: "" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const set = (k) => (e) => setFilters((x) => ({ ...x, [k]: e.target.value }));

  const run = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const p = new URLSearchParams();
      if (f.includes("dates") && filters.from) p.set("date_from", filters.from);
      if (f.includes("dates") && filters.to) p.set("date_to", filters.to);
      if (f.includes("as_of") && filters.to) p.set("as_of", filters.to);
      if (filters.department) p.set("department_id", filters.department);
      if (filters.supplier) p.set("supplier_id", filters.supplier);
      if (filters.location) p.set("location_id", filters.location);
      const qs = p.toString();
      const endpoint = report.endpoint || report.key;
      // The general ledger can show every account when the optional account
      // filter is left blank. Selecting an account narrows it to that ledger.
      const path = f.includes("account") && filters.account
        ? `${base}/${endpoint}/${filters.account}`
        : `${base}/${endpoint}`;
      setData(await apiFetch(`${path}${qs ? `?${qs}` : ""}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report.key, report.endpoint, JSON.stringify(filters)]);

  // Load once when the page opens. After that, the Show button reloads.
  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report.key]);

  const rows = (Array.isArray(data) ? data : data?.rows ?? data?.lines ?? itemsOf(data || [])).filter((r) => r && typeof r === "object");
  const cols = rows.length
    ? Object.keys(rows[0]).filter((k) => k !== "id" && !k.endsWith("_id") && (typeof rows[0][k] !== "object" || rows[0][k] === null || rows[0][k].name))
    : [];
  const totals = Object.entries(data && !Array.isArray(data) ? data.totals ?? data.summary ?? data : {}).filter(([, v]) => typeof v === "number");

  return (
    <main className="page page-wide">
      <Link href={base.replace("/reports", "") + "/reports"} className="back-link">
        <span aria-hidden="true">←</span> {backLabel}
      </Link>
      <h1 className="page-title">{report.title}</h1>
      <p className="card-text">{report.text}</p>

      {f.length > 0 && <form
        className="card form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        {f.includes("dates") && (
          <>
            <TextField label="From" type="date" value={filters.from} onChange={set("from")} />
            <TextField label="To" type="date" value={filters.to} onChange={set("to")} />
          </>
        )}
        {f.includes("as_of") && <TextField label="Show balances as of" type="date" value={filters.to} onChange={(e) => setFilters((x) => ({ ...x, to: e.target.value }))} />}
        {f.includes("account") && <SelectField label="Account (optional)" placeholder="All accounts" options={accountOptions} value={filters.account} onChange={set("account")} />}
        {f.includes("department") && <SelectField label="Department" placeholder="All departments" options={departments.options} value={filters.department} onChange={set("department")} />}
        {f.includes("supplier") && <SelectField label="Supplier" placeholder="All suppliers" options={suppliers.options} value={filters.supplier} onChange={set("supplier")} />}
        {f.includes("location") && <SelectField label="Store" placeholder="All stores" options={locations.options} value={filters.location} onChange={set("location")} />}
        <div>
          <Button type="submit" loading={loading} loadingText="Loading…">
            Show report
          </Button>
        </div>
      </form>}

      <Alert kind="error">{error || accountData.error || departments.error || suppliers.error || locations.error}</Alert>
      {loading && !data && <div className="skeleton" aria-hidden="true" />}

      {totals.length > 0 && (
        <div className="stats">
          {totals.map(([k, v]) => (
            <div key={k} className="stat stat-blue">
              <span className="stat-number">{isMoney(k) ? money(v) : v}</span>
              <span className="stat-label">{humanize(k)}</span>
            </div>
          ))}
        </div>
      )}

      {data && rows.length === 0 && !error && (
        <div className="card">
          <h2 className="card-title">Nothing to show</h2>
          <p className="card-text">There is nothing for these choices. Try a wider date range.</p>
        </div>
      )}

      {rows.length > 0 && (
        <section className="card">
          <table className="compare">
            <thead>
              <tr>
                {cols.map((c) => (
                  <th key={c}>{humanize(c.replace(/_name$/, ""))}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id ?? i}>
                  {cols.map((c, j) => (
                    <td key={c} data-label={humanize(c.replace(/_name$/, ""))}>
                      {j === 0 ? <strong>{show(c, r[c])}</strong> : show(c, r[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}
