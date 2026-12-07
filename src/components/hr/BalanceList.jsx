// frontend/src/components/hr/BalanceList.jsx
"use client";

import Link from "next/link";
import { balanceOf, daysText } from "@/lib/hr";
import { itemsOf } from "@/lib/org";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";

// One person's leave days: what was given, what was used, what is left.
export default function BalanceList({ employeeId }) {
  const { data, loading, error } = useGet(employeeId ? `/hr/leave-balances/${employeeId}` : null);
  const rows = itemsOf(data?.balances ?? []).map(balanceOf);

  return (
    <section className="card">
      <h2 className="card-title">Leave days</h2>
      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      <Alert kind="error">{error}</Alert>
      {data && rows.length === 0 && <p className="card-text">No leave days have been given yet.</p>}
      <ul className="line-list">
        {rows.map((b) => (
          <li key={b.id} className="line-card">
            <Link href={`/hr/entitlements/${b.id}`} className="result-label">{b.label}</Link>
            <span className="stock-qty">{daysText(b.remaining, b.unit)} left</span>
            <span className="result-type">
              {b.granted != null && `Given ${daysText(b.granted, b.unit)}`}
              {b.used != null && ` · Used ${daysText(b.used, b.unit)}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}