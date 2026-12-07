"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useGet } from "@/lib/useGet";
import { money } from "@/lib/format";
import { humanize } from "@/lib/tasks";
import { itemsOf } from "@/lib/org";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

const ACCOUNT_TYPES = ["asset", "liability", "equity", "revenue", "expense"];
const CASH_CLASSES = ["operating", "investing", "financing", "non_cash"];
const accountLabel = (account) => `${account.code} — ${account.name}`;

export function ChartOfAccounts() {
  const { data, loading, error, reload } = useGet("/finance/accounts");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [updating, setUpdating] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const [form, setForm] = useState({ code: "", name: "", account_type: "asset", description: "", account_group: "", is_cash_account: false, posting_allowed: true, allows_reconciliation: false, cash_flow_class: "operating" });
  const accounts = itemsOf(data || {});
  const filtered = useMemo(() => accounts.filter((a) =>
    (!type || a.account_type === type) && (!query || `${a.code} ${a.name} ${a.account_group || ""}`.toLowerCase().includes(query.toLowerCase()))),
  [accounts, query, type]);

  async function create(e) {
    e.preventDefault(); setSaving(true); setProblem(""); setMessage("");
    try {
      await apiFetch("/finance/accounts", { method: "POST", body: { ...form, code: form.code.trim(), name: form.name.trim(), account_group: form.account_group.trim() || "Unclassified" } });
      setForm({ code: "", name: "", account_type: "asset", description: "", account_group: "", is_cash_account: false, posting_allowed: true, allows_reconciliation: false, cash_flow_class: "operating" });
      setShowForm(false); setMessage("Account added to the chart."); await reload();
    } catch (err) { setProblem(err.message); }
    finally { setSaving(false); }
  }
  async function toggleActive(account) {
    setUpdating(account.id); setProblem(""); setMessage("");
    try { await apiFetch(`/finance/accounts/${account.id}`, { method: "PATCH", body: { is_active: account.is_active === false } }); setMessage(`${account.code} ${account.is_active === false ? "activated" : "deactivated"}.`); await reload(); }
    catch (err) { setProblem(err.message); }
    finally { setUpdating(""); }
  }

  return <main className="page page-wide">
    <Link href="/finance" className="back-link">← Finance</Link>
    <header className="home-hello"><h1 className="page-title">Chart of accounts</h1><p className="home-date">The accounts used to organise every financial entry and report.</p></header>
    <div className="next-step"><strong>Before posting:</strong> confirm that account codes and categories match your accountant’s chart.</div>
    <Alert kind="success">{message}</Alert><Alert>{error || problem}</Alert>
    <section className="card">
      <div className="decision-buttons" style={{ justifyContent: "space-between", alignItems: "end" }}>
        <TextField label="Find an account" placeholder="Search by code, name or group" value={query} onChange={(e) => setQuery(e.target.value)} />
        <SelectField label="Account type" placeholder="All types" options={ACCOUNT_TYPES.map((x) => ({ id: x, label: humanize(x) }))} value={type} onChange={(e) => setType(e.target.value)} />
        <Button onClick={() => { setShowForm((v) => !v); setProblem(""); }}>{showForm ? "Close form" : "Add account"}</Button>
      </div>
      {showForm && <form className="form-stack" onSubmit={create}>
        <h2 className="card-title">Add an account</h2>
        <p className="card-text">Use a code and name your finance team recognises. Account codes can be changed later only through an accountant’s controlled setup process.</p>
        <div className="form-grid"><TextField label="Account code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <TextField label="Account name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <SelectField label="Account type" options={ACCOUNT_TYPES.map((x) => ({ id: x, label: humanize(x) }))} value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value })} />
          <TextField label="Group" hint="For example: Current assets" value={form.account_group} onChange={(e) => setForm({ ...form, account_group: e.target.value })} />
          <SelectField label="Cash flow category" options={CASH_CLASSES.map((x) => ({ id: x, label: humanize(x) }))} value={form.cash_flow_class} onChange={(e) => setForm({ ...form, cash_flow_class: e.target.value })} />
          <TextField label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <label className="check-row"><input type="checkbox" checked={form.is_cash_account} onChange={(e) => setForm({ ...form, is_cash_account: e.target.checked })} /> This is a cash or bank account</label>
        <label className="check-row"><input type="checkbox" checked={form.allows_reconciliation} onChange={(e) => setForm({ ...form, allows_reconciliation: e.target.checked })} /> Allow matching to statements</label>
        <label className="check-row"><input type="checkbox" checked={form.posting_allowed} onChange={(e) => setForm({ ...form, posting_allowed: e.target.checked })} /> Allow direct journal entries to this account</label>
        <div className="decision-buttons"><Button type="submit" loading={saving} loadingText="Saving…">Save account</Button><Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button></div>
      </form>}
    </section>
    <section className="card">
      <h2 className="card-title">Accounts {loading ? "· Loading…" : `· ${filtered.length}`}</h2>
      {filtered.length === 0 && !loading ? <p className="card-text">No accounts match those choices.</p> : <div className="table-scroll"><table className="compare"><thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Group</th><th>Cash flow</th><th>Posting</th><th>Status</th><th></th></tr></thead>
        <tbody>{filtered.map((a) => <tr key={a.id}><td><strong>{a.code}</strong></td><td>{a.name}{a.description && <small className="result-type">{a.description}</small>}</td><td>{humanize(a.account_type)}</td><td>{a.account_group || "—"}</td><td>{humanize(a.cash_flow_class || "operating")}</td><td>{a.posting_allowed ? "Direct entries allowed" : "Group only"}</td><td>{a.is_active === false ? "Inactive" : "Active"}</td><td><Button variant="secondary" loading={updating === a.id} loadingText="Saving…" onClick={() => toggleActive(a)}>{a.is_active === false ? "Activate" : "Deactivate"}</Button></td></tr>)}</tbody></table></div>}
    </section>
  </main>;
}

export function PostingSetup() {
  const setup = useGet("/finance/accounting/setup");
  const accountsResult = useGet("/finance/accounts?active=true");
  const accounts = itemsOf(accountsResult.data || {}).filter((a) => a.is_active && a.posting_allowed);
  const [busy, setBusy] = useState(""); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  const roles = setup.data?.account_roles || []; const categories = setup.data?.categories || []; const products = setup.data?.product_categories || []; const importRules = setup.data?.import_description_rules || [];
  const departmentMappings = setup.data?.department_revenue_accounts || []; const departments = setup.data?.departments || []; const analyticAccounts = setup.data?.analytic_accounts || [];
  async function saveRole(role, accountId) { setBusy(role.role_key); setError(""); setMessage(""); try { await apiFetch(`/finance/accounting/roles/${role.role_key}`, { method: "PUT", body: { account_id: accountId } }); setMessage(`${role.label} mapping saved.`); await setup.reload(); } catch (e) { setError(e.message); } finally { setBusy(""); } }
  async function saveCategory(row, accountId) { setBusy(`${row.entry_kind}:${row.category_key}`); setError(""); setMessage(""); try { await apiFetch("/finance/accounting/categories", { method: "PUT", body: { entry_kind: row.entry_kind, category_key: row.category_key, account_id: accountId } }); setMessage(`${humanize(row.category_key)} mapping saved.`); await setup.reload(); } catch (e) { setError(e.message); } finally { setBusy(""); } }
  async function saveImportRule(rule, categoryKey) { setBusy(rule.id); setError(""); setMessage(""); try { await apiFetch(`/finance/accounting/import-description-rules/${rule.id}`, { method: "PATCH", body: { category_key: categoryKey } }); setMessage(`Saved choice for “${rule.description_key}” updated.`); await setup.reload(); } catch (e) { setError(e.message); } finally { setBusy(""); } }
  async function forgetImportRule(rule) { setBusy(rule.id); setError(""); setMessage(""); try { await apiFetch(`/finance/accounting/import-description-rules/${rule.id}`, { method: "DELETE" }); setMessage(`The saved choice for “${rule.description_key}” will no longer be used.`); await setup.reload(); } catch (e) { setError(e.message); } finally { setBusy(""); } }
  async function saveProduct(row, form) { setBusy(row.id); setError(""); setMessage(""); try { const body = Object.fromEntries(Object.entries(form).filter(([, v]) => v)); await apiFetch(`/finance/accounting/product-categories/${row.id}`, { method: "PUT", body }); setMessage(`${row.name} mapping saved.`); await setup.reload(); } catch (e) { setError(e.message); } finally { setBusy(""); } }
  async function saveDepartmentMapping(form) { setBusy("department-mapping"); setError(""); setMessage(""); try { await apiFetch("/finance/accounting/department-revenue-accounts", { method: "PUT", body: form }); setMessage("Department revenue account saved. Future entries will use it automatically."); await setup.reload(); } catch (e) { setError(e.message); } finally { setBusy(""); } }
  async function deactivateDepartmentMapping(mapping) { setBusy(mapping.id); setError(""); setMessage(""); try { await apiFetch(`/finance/accounting/department-revenue-accounts/${mapping.id}`, { method: "DELETE" }); setMessage(`${mapping.department_name} / ${humanize(mapping.service_key)} mapping deactivated.`); await setup.reload(); } catch (e) { setError(e.message); } finally { setBusy(""); } }
  async function createAnalyticValue(form) { setBusy("analytic-value"); setError(""); setMessage(""); try { await apiFetch("/finance/accounting/analytic-accounts", { method: "POST", body: form }); setMessage("Analytic reporting value added."); await setup.reload(); } catch (e) { setError(e.message); } finally { setBusy(""); } }
  const optionsFor = (expected) => accounts.filter((a) => a.account_type === expected).map((a) => ({ id: a.id, label: accountLabel(a) }));

  return <main className="page page-wide"><Link href="/finance" className="back-link">← Finance</Link>
    <header className="home-hello"><h1 className="page-title">Posting setup</h1><p className="home-date">Choose which accounts the system uses when it records common transactions.</p></header>
    <div className="next-step"><strong>Changes apply to future entries.</strong> Existing posted journals keep their original accounts.</div><Alert kind="success">{message}</Alert><Alert>{error || setup.error || accountsResult.error}</Alert>
    <section className="card"><h2 className="card-title">Core posting roles</h2><p className="card-text">These are the accounts used for cash, receivables, stock, taxes and payables.</p>
      <div className="mapping-list">{roles.map((role) => <RoleMapping key={role.role_key} role={role} options={optionsFor(role.expected_account_type)} busy={busy === role.role_key} onSave={saveRole} />)}</div>
    </section>
    <section className="card"><h2 className="card-title">Revenue and expense categories</h2><p className="card-text">Use these mappings for manually entered or uploaded revenue and expense categories.</p>
      <div className="mapping-list">{categories.map((row) => <CategoryMapping key={`${row.entry_kind}:${row.category_key}`} row={row} options={optionsFor(row.entry_kind)} busy={busy === `${row.entry_kind}:${row.category_key}`} onSave={saveCategory} />)}</div>
    </section>
    <section className="card"><h2 className="card-title">Department revenue accounts</h2><p className="card-text">Set the account and reference prefix for each department and service. Staff select the department and service in an upload; Finance does not need them to enter account codes.</p>
      <div className="mapping-list">{departmentMappings.map((mapping) => <div className="mapping-row" key={mapping.id}>
        <div><strong>{mapping.department_code} — {mapping.department_name} · {humanize(mapping.service_key)}</strong><p className="field-hint">{mapping.account_code} — {mapping.account_name} · references start {mapping.reference_prefix}</p>
          {mapping.analytic_name && <p className="field-hint">Patient type: {mapping.analytic_name}</p>}</div>
        <Button type="button" variant="secondary" loading={busy === mapping.id} loadingText="Removing…" onClick={() => deactivateDepartmentMapping(mapping)}>Deactivate</Button>
      </div>)}</div>
      <DepartmentRevenueMappingForm departments={departments} accounts={optionsFor("revenue")} analyticAccounts={analyticAccounts.filter((a) => a.dimension_key === "patient_type")} busy={busy === "department-mapping"} onSave={saveDepartmentMapping} />
    </section>
    <section className="card"><h2 className="card-title">Analytic reporting values</h2><p className="card-text">These labels help split a department’s journal activity, for example by inpatient or outpatient patient type.</p>
      <div className="mapping-list">{analyticAccounts.map((value) => <div className="mapping-row" key={value.id}><div><strong>{humanize(value.dimension_key)} · {value.name}</strong><p className="field-hint">Code: {value.code}</p></div></div>)}</div>
      <AnalyticValueForm busy={busy === "analytic-value"} onSave={createAnalyticValue} />
    </section>
    {importRules.length > 0 && <section className="card"><h2 className="card-title">Remembered upload descriptions</h2><p className="card-text">Finance can review, change or remove choices saved from earlier uploads.</p>
      <div className="mapping-list">{importRules.map((rule) => <ImportDescriptionRule key={rule.id} rule={rule} categories={categories.filter((c) => c.entry_kind === rule.entry_kind)} busy={busy === rule.id} onSave={saveImportRule} onForget={forgetImportRule} />)}</div>
    </section>}
    <section className="card"><h2 className="card-title">Product categories</h2><p className="card-text">Assign revenue, expense and stock accounts by product category. Leave a field empty if that account type does not apply.</p>
      <div className="mapping-list">{products.map((row) => <ProductMapping key={row.id} row={row} options={accounts} busy={busy === row.id} onSave={saveProduct} />)}</div>
      {!products.length && !setup.loading && <p className="card-text">No active product categories were found.</p>}
    </section>
  </main>;
}

function RoleMapping({ role, options, busy, onSave }) {
  const [value, setValue] = useState(role.account_id || "");
  return <form className="mapping-row" onSubmit={(e) => { e.preventDefault(); onSave(role, value); }}><div><strong>{role.label}</strong><p className="field-hint">Needs an {humanize(role.expected_account_type)} account.</p></div>
    <SelectField label={`${role.label} account`} options={options} value={value} onChange={(e) => setValue(e.target.value)} />
    <Button type="submit" variant="secondary" loading={busy} loadingText="Saving…" disabled={!value || value === role.account_id}>Save</Button></form>;
}
function CategoryMapping({ row, options, busy, onSave }) {
  const [value, setValue] = useState(row.account_id || "");
  return <form className="mapping-row" onSubmit={(e) => { e.preventDefault(); onSave(row, value); }}><div><strong>{humanize(row.category_key)}</strong><p className="field-hint">{humanize(row.entry_kind)} import category</p></div>
    <SelectField label={`${humanize(row.category_key)} account`} options={options} value={value} onChange={(e) => setValue(e.target.value)} />
    <Button type="submit" variant="secondary" loading={busy} loadingText="Saving…" disabled={!value || value === row.account_id}>Save</Button></form>;
}
function ImportDescriptionRule({ rule, categories, busy, onSave, onForget }) {
  const [value, setValue] = useState(rule.category_key || "");
  const options = categories.map((c) => ({ id: c.category_key, label: `${humanize(c.category_key)} · ${c.code}` }));
  return <div className="mapping-row"><div><strong>{rule.description_key}</strong><p className="field-hint">{humanize(rule.entry_kind)} · currently {humanize(rule.category_key)} ({rule.account_code})</p></div>
    <SelectField label={`Category for ${rule.description_key}`} options={options} value={value} onChange={(e) => setValue(e.target.value)} />
    <Button type="button" variant="secondary" loading={busy} loadingText="Saving…" disabled={!value || value === rule.category_key} onClick={() => onSave(rule, value)}>Save</Button>
    <Button type="button" variant="secondary" loading={busy} loadingText="Removing…" onClick={() => onForget(rule)}>Forget</Button>
  </div>;
}
function ProductMapping({ row, options, busy, onSave }) {
  const [form, setForm] = useState({ revenue_account_id: row.revenue_account_id || "", expense_account_id: row.expense_account_id || "", inventory_account_id: row.inventory_account_id || "" });
  const opts = (type) => options.filter((a) => a.account_type === type).map((a) => ({ id: a.id, label: accountLabel(a) }));
  return <form className="product-mapping" onSubmit={(e) => { e.preventDefault(); onSave(row, form); }}><h3>{row.name}</h3><div className="form-grid">
    <SelectField label="Sales revenue" placeholder="Use default" options={opts("revenue")} value={form.revenue_account_id} onChange={(e) => setForm({ ...form, revenue_account_id: e.target.value })} />
    <SelectField label="Cost of goods" placeholder="Use default" options={opts("expense")} value={form.expense_account_id} onChange={(e) => setForm({ ...form, expense_account_id: e.target.value })} />
    <SelectField label="Inventory asset" placeholder="Use default" options={opts("asset")} value={form.inventory_account_id} onChange={(e) => setForm({ ...form, inventory_account_id: e.target.value })} />
    </div><Button type="submit" variant="secondary" loading={busy} loadingText="Saving…">Save product mapping</Button></form>;
}

function DepartmentRevenueMappingForm({ departments, accounts, analyticAccounts, busy, onSave }) {
  const [form, setForm] = useState({ department_id: "", service_key: "general", account_id: "", reference_prefix: "", analytic_account_id: "" });
  const departmentOptions = departments.map((d) => ({ id: d.id, label: `${d.code} — ${d.name}` }));
  return <form className="product-mapping" onSubmit={(e) => { e.preventDefault(); onSave({ ...form, service_key: form.service_key.trim().toLowerCase(), reference_prefix: form.reference_prefix.trim().toUpperCase(), analytic_account_id: form.analytic_account_id || null }); }}>
    <h3>Add or update a department service mapping</h3><p className="field-hint">Use a short service key such as general, inpatient or outpatient. The code in the spreadsheet must match it.</p>
    <div className="form-grid">
      <SelectField label="Department" required placeholder="Choose a department" options={departmentOptions} value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} />
      <TextField label="Service key" required value={form.service_key} onChange={(e) => setForm({ ...form, service_key: e.target.value })} />
      <SelectField label="Revenue account" required options={accounts} value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })} />
      <TextField label="Reference prefix" required hint="For example AE-OP or LAB" value={form.reference_prefix} onChange={(e) => setForm({ ...form, reference_prefix: e.target.value.toUpperCase() })} />
      <SelectField label="Patient type tag" placeholder="No patient type tag" options={analyticAccounts.map((a) => ({ id: a.id, label: a.name }))} value={form.analytic_account_id} onChange={(e) => setForm({ ...form, analytic_account_id: e.target.value })} />
    </div>
    <Button type="submit" loading={busy} loadingText="Saving…" disabled={!form.department_id || !form.account_id || !form.reference_prefix.trim()}>Save department mapping</Button>
  </form>;
}

function AnalyticValueForm({ busy, onSave }) {
  const [form, setForm] = useState({ dimension_key: "patient_type", code: "", name: "" });
  return <form className="product-mapping" onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
    <h3>Add a reporting value</h3><div className="form-grid">
      <TextField label="Dimension key" required hint="For example patient_type" value={form.dimension_key} onChange={(e) => setForm({ ...form, dimension_key: e.target.value.toLowerCase().replace(/\s+/g, "_") })} />
      <TextField label="Value code" required hint="For example emergency" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toLowerCase().replace(/\s+/g, "_") })} />
      <TextField label="Display name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
    </div><Button type="submit" loading={busy} loadingText="Saving…" disabled={!form.dimension_key || !form.code || !form.name}>Add reporting value</Button>
  </form>;
}
