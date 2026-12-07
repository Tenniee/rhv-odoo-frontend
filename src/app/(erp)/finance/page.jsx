// frontend/src/app/(erp)/finance/page.jsx
"use client";

import Link from "next/link";
import { FINANCE_GROUPS, FINANCE_KINDS } from "@/config/finance";
import { money } from "@/lib/format";
import { useGet } from "@/lib/useGet";
import { humanize } from "@/lib/tasks";
import Alert from "@/components/ui/Alert";

// Explicit labels and types for the numbers /finance/overview returns.
// "type" decides formatting, so a count like draft_revenue_entries is never shown as money.
// Add an href to make a card clickable (only /finance/invoices and /finance/journals are known routes here).
const OVERVIEW_STATS = {
  bills_for_review: { label: "Supplier bills being prepared or reviewed", type: "count" },
  bills_ready_for_payment: { label: "Supplier bills ready for payment", type: "count" },
  outstanding_payables: { label: "Outstanding payables", type: "money" },
  draft_invoices: { label: "Draft customer invoices", type: "count", href: "/finance/invoices" },
  draft_revenue_entries: { label: "Draft revenue entries", type: "count" },
  expense_entries_for_review: { label: "Expense entries being prepared or reviewed", type: "count" },
  draft_journal_entries: { label: "Draft journal entries", type: "count", href: "/finance/journals" },
  periods_past_end_date: { label: "Finished periods still open", type: "count", href: "/finance/periods" },
  periods_ready_to_close: { label: "Periods ready to close", type: "count", href: "/finance/periods" },
};

// Fallback for any key not listed above: guess money from the name, but never when it says count/number/entries/bills.
const guessMoney = (k) =>
  /amount|total|balance|owed|payable|spend|spent|budget|value|cash|paid/i.test(k) &&
  !/count|number|entries|bills|invoices/i.test(k);

const toNumber = (v) => (v !== null && v !== "" && !Number.isNaN(Number(v)) ? Number(v) : null);

export default function FinanceHome() {
  const { data, error } = useGet("/finance/overview");

  const stats = Object.entries(data || {})
    .map(([key, raw]) => {
      const value = toNumber(raw);
      if (value === null) return null;
      const known = OVERVIEW_STATS[key];
      return {
        key,
        value,
        label: known?.label ?? humanize(key),
        isMoney: known ? known.type === "money" : guessMoney(key),
        href: known?.href,
      };
    })
    .filter(Boolean);

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">Finance</h1>
        <p className="home-date">Choose what you would like to do.</p>
      </header>

      <Alert kind="error">{error}</Alert>

      {stats.length > 0 && (
        <div className="stats">
          {stats.map((s) => {
            const body = (
              <>
                <span className="stat-number">{s.isMoney ? money(s.value) : s.value}</span>
                <span className="stat-label">{s.label}</span>
              </>
            );
            return s.href ? (
              <Link key={s.key} href={s.href} className="stat stat-blue">
                {body}
              </Link>
            ) : (
              <div key={s.key} className="stat stat-blue">
                {body}
              </div>
            );
          })}
        </div>
      )}

      {FINANCE_GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className="section-title">{g.title}</h2>
          <div className="tiles">
            {g.kinds.map((k) => {
              const c = FINANCE_KINDS[k];
              return (
                <Link key={k} href={`/finance/${k}`} className="tile">
                  <span className="tile-icon" aria-hidden="true">
                    {c.icon}
                  </span>
                  <span className="tile-title">{c.title}</span>
                  <span className="tile-text">{c.intro.split(".")[0]}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      <section>
        <h2 className="section-title">Reports and periods</h2>
        <div className="tiles">
          <Link href="/finance/reports" className="tile">
            <span className="tile-icon" aria-hidden="true">
              📊
            </span>
            <span className="tile-title">Reports</span>
            <span className="tile-text">What we owe, spending, revenue, budgets and stock value</span>
          </Link>
          <Link href="/uploads/new?area=finance" className="tile">
            <span className="tile-icon" aria-hidden="true">
              📤
            </span>
            <span className="tile-title">Upload from a file</span>
            <span className="tile-text">Add many revenue or expense entries at once</span>
          </Link>
          <Link href="/finance/periods" className="tile">
            <span className="tile-icon" aria-hidden="true">
              {FINANCE_KINDS.periods.icon}
            </span>
            <span className="tile-title">{FINANCE_KINDS.periods.title}</span>
            <span className="tile-text">Open and close the books for a month or year</span>
          </Link>
        </div>
      </section>

      <section>
        <h2 className="section-title">Accounting</h2>
        <p className="card-text">Accounts, journals and customer balances created from the system’s transactions.</p>
        <div className="tiles">
          <Link href="/finance/accounts" className="tile"><span className="tile-icon" aria-hidden="true">▦</span><span className="tile-title">Chart of accounts</span><span className="tile-text">View account codes and add accounts</span></Link>
          <Link href="/finance/accounting/setup" className="tile"><span className="tile-icon" aria-hidden="true">⚙</span><span className="tile-title">Posting setup</span><span className="tile-text">Choose which accounts transactions use</span></Link>
          <Link href="/finance/journals" className="tile"><span className="tile-icon" aria-hidden="true">📒</span><span className="tile-title">Journal entries</span><span className="tile-text">Review automatic entries and controlled corrections</span></Link>
          <Link href="/finance/invoices" className="tile"><span className="tile-icon" aria-hidden="true">🧾</span><span className="tile-title">Customer invoices</span><span className="tile-text">Bill patients, insurers and organisations</span></Link>
          <Link href="/finance/credit-notes" className="tile"><span className="tile-icon" aria-hidden="true">↩</span><span className="tile-title">Customer credit notes</span><span className="tile-text">Correct or reduce an invoice with a recorded credit</span></Link>
          <Link href="/finance/customers" className="tile"><span className="tile-icon" aria-hidden="true">👥</span><span className="tile-title">Customers and payers</span><span className="tile-text">Manage billing records and statements</span></Link>
          <Link href="/finance/taxes" className="tile"><span className="tile-icon" aria-hidden="true">▤</span><span className="tile-title">Tax rates</span><span className="tile-text">Manage rates and review tax summaries</span></Link>
          <Link href="/finance/accounting/exceptions" className="tile"><span className="tile-icon" aria-hidden="true">⚠</span><span className="tile-title">Accounting exceptions</span><span className="tile-text">Resolve transactions waiting for accounting review</span></Link>
        </div>
      </section>
    </main>
  );
}