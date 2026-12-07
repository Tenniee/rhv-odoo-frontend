// frontend/src/components/organisation/EmployeeImport.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { downloadText, parseCsv } from "@/lib/csv";
import { itemsOf } from "@/lib/org";
import ConfirmBox from "@/components/admin/ConfirmBox";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

const TEMPLATE = "staff_number,first_name,last_name,department,type_of_staff,email,phone,date_started\nRHV-0001,Ngozi,Adeyemi,Pharmacy,Pharmacist,ngozi@example.org,08030000000,2024-03-01\n";

// Which column heading means which field (case and spaces do not matter).
const ALIASES = {
  employee_no: ["staff_number", "staff_no", "employee_no", "employee_number", "staff_id"],
  first_name: ["first_name", "firstname", "first"],
  last_name: ["last_name", "lastname", "surname"],
  department: ["department", "department_name", "dept"],
  employee_category: ["type_of_staff", "category", "employee_category", "staff_type"],
  email: ["email", "email_address"],
  phone: ["phone", "phone_number", "mobile"],
  hired_on: ["date_started", "hired_on", "hire_date", "date_hired", "start_date"],
};
const norm = (h) => String(h).toLowerCase().trim().replace(/[\s-]+/g, "_");

function pick(row, field) {
  const names = ALIASES[field];
  for (const h of Object.keys(row)) if (names.includes(norm(h))) return row[h];
  return "";
}

// Excel often rewrites dates as 27/10/2026. Turn those into 2026-10-27
// (day first, as in Nigeria). Anything else is passed on unchanged.
function isoDate(v) {
  const t = String(v).trim();
  let m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(t);
  let y, mo, d;
  if (m) [, d, mo, y] = m;
  else if ((m = /^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/.exec(t))) [, y, mo, d] = m;
  else return t;
  const date = new Date(Date.UTC(+y, +mo - 1, +d));
  if (date.getUTCFullYear() !== +y || date.getUTCMonth() !== +mo - 1 || date.getUTCDate() !== +d) return t;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

const FIELD_NAMES = {
  employee_no: "Staff number",
  first_name: "First name",
  last_name: "Surname",
  email: "Email",
  phone: "Phone",
  department_id: "Department",
  employee_category: "Type of staff",
  hired_on: "Start date",
};

// "hired_on  Input should be a valid date…" -> "Start date: that is not a valid date…"
function friendly(e) {
  const text = String(e);
  if (!/validation error/i.test(text)) return text;
  const lines = text.split("\n").map((l) => l.replace(/\s+$/, ""));
  const out = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i] || /^\s/.test(lines[i]) || /validation error/i.test(lines[i])) continue;
    const msg = (lines[i + 1] || "").trim().replace(/\s*\[type=.*$/, "");
    const field = FIELD_NAMES[lines[i].trim()] || lines[i].trim();
    const hint = /date/i.test(msg) ? " Use day/month/year, for example 27/10/2026." : /email/i.test(msg) ? " Check the email address." : "";
    out.push(`${field}: ${msg}.${hint}`.replace(/\.\./g, "."));
  }
  return out.length ? out.join(" ") : text.split("\n").slice(0, 2).join(" · ");
}

// Add many employees from a spreadsheet saved as CSV:
// choose file -> check it (nothing is saved yet) -> confirm.
export default function EmployeeImport() {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null); // { id, row_count, valid_count, error_count, bad: [] }
  const [done, setDone] = useState("");
  const [depts, setDepts] = useState([]);
  const [deptError, setDeptError] = useState("");

  // The department names, so people can copy the spelling into their sheet.
  useEffect(() => {
    apiFetch("/departments?limit=100")
      .then((d) => setDepts(itemsOf(d).filter((x) => x.is_active !== false).map((x) => String(x.name)).sort((a, b) => a.localeCompare(b))))
      .catch((err) => setDeptError(err.message));
  }, []);

  async function choose(e) {
    const f = e.target.files?.[0];
    setResult(null);
    setDone("");
    setError("");
    if (!f) return;
    setFile(f);
    try {
      const { rows: r } = parseCsv(await f.text());
      if (!r.length) throw new Error("That file has no rows. Please check it and try again.");
      setRows(r);
    } catch (err) {
      setRows([]);
      setError(err.message);
    }
  }

  async function check() {
    setChecking(true);
    setError("");
    setResult(null);
    try {
      // Departments are typed by name in the file; the system needs their ids.
      const depts = itemsOf(await apiFetch("/departments?limit=100"));
      const byName = Object.fromEntries(depts.map((d) => [String(d.name).toLowerCase().trim(), d.id]));
      const unknown = new Set();
      const body = rows.map((r) => {
        const out = {};
        for (const f of Object.keys(ALIASES)) {
          if (f === "department") continue;
          const v = pick(r, f);
          if (v) out[f] = f === "hired_on" ? isoDate(v) : v;
        }
        const dn = pick(r, "department");
        if (dn) {
          const id = byName[dn.toLowerCase().trim()];
          if (id) out.department_id = id;
          else unknown.add(dn);
        }
        return out;
      });
      if (unknown.size) throw new Error(`These departments are not on the system yet: ${[...unknown].join(", ")}. Add them first, or fix the spelling in the file.`);

      const key = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const res = await apiFetch("/employees/imports", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: { source_name: file?.name || "employees.csv", rows: body },
      });
      const id = res?.batch?.id;
      let bad = [];
      if (id && res.error_count > 0) {
        const detail = await apiFetch(`/employees/imports/${id}`);
        bad = (detail?.rows ?? [])
          .filter((r) => (r.validation_errors || []).length)
          .map((r) => ({
            n: r.row_number,
            who: [r.raw_data?.first_name, r.raw_data?.last_name].filter(Boolean).join(" ") || r.raw_data?.employee_no || "",
            problems: r.validation_errors.map(friendly),
          }));
      }
      setResult({ id, row_count: res.row_count, valid_count: res.valid_count, error_count: res.error_count, bad });
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <main className="page">
      <Link href="/organisation/employees" className="back-link">
        <span aria-hidden="true">←</span> All employees
      </Link>
      <h1 className="page-title">Add many employees</h1>

      {done ? (
        <section className="card">
          <Alert kind="success">{done}</Alert>
          <Link href="/organisation/employees" className="btn btn-primary">
            See the employees
          </Link>
        </section>
      ) : (
        <>
          <section className="card form-stack">
            <h2 className="card-title">1. Get the file ready</h2>
            <p className="card-text">Fill in a spreadsheet and save it as CSV. Use the sample so the columns are right. Type the department exactly as it appears on the system.</p>
            <div>
              <Button variant="secondary" onClick={() => downloadText("employees-sample.csv", TEMPLATE)}>
                Download the sample file
              </Button>
            </div>
            <h3 className="card-title">Departments, exactly as they should be typed</h3>
            <Alert kind="error">{deptError}</Alert>
            {depts.length === 0 && !deptError && <p className="card-text">Loading…</p>}
            {depts.length > 0 && (
              <ul className="dept-lines" aria-label="Department names">
                {depts.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="card form-stack">
            <h2 className="card-title">2. Choose your file</h2>
            <input className="input" type="file" accept=".csv,text/csv" onChange={choose} aria-label="Choose your CSV file" />
            {rows.length > 0 && <p className="card-text">{rows.length} {rows.length === 1 ? "person" : "people"} found in the file. Nothing is saved yet.</p>}
            <Alert kind="error">{error}</Alert>
            <div>
              <Button onClick={check} disabled={!rows.length} loading={checking} loadingText="Checking…">
                Check the file
              </Button>
            </div>
          </section>

          {result && (
            <section className="card">
              <h2 className="card-title">3. Check the result</h2>
              <div className="stats">
                <div className="stat stat-blue">
                  <span className="stat-number">{result.valid_count}</span>
                  <span className="stat-label">Ready to add</span>
                </div>
                <div className={`stat ${result.error_count ? "stat-red" : "stat-blue"}`}>
                  <span className="stat-number">{result.error_count}</span>
                  <span className="stat-label">Need fixing</span>
                </div>
              </div>

              {result.error_count > 0 ? (
                <>
                  <p className="card-text">Nobody has been added. Fix these rows in your file, then choose it again and check.</p>
                  <ul className="review-lines">
                    {result.bad.map((b) => (
                      <li key={b.n}>
                        <span className="result-label">{`Row ${b.n}${b.who ? ` · ${b.who}` : ""}`}</span>
                        <span className="result-type wrap">{b.problems.join(" | ")}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <ConfirmBox
                  button={`Add ${result.valid_count} ${result.valid_count === 1 ? "employee" : "employees"}`}
                  variant="primary"
                  explain="These people will be added to the staff list. This cannot be undone in one step."
                  details={[["File", file?.name || ""], ["People", String(result.valid_count)]]}
                  confirm="Yes, add them"
                  saving="Adding…"
                  onConfirm={async () => {
                    const r = await apiFetch(`/employees/imports/${result.id}/confirm`, { method: "POST" });
                    return r?.employees_created != null ? `${r.employees_created} employees were added.` : r?.message || "Done.";
                  }}
                  onDone={setDone}
                />
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}