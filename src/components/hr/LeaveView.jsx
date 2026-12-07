// frontend/src/components/hr/LeaveView.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { daysText, leaveOf, leaveStatus } from "@/lib/hr";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import LeaveActions from "@/components/hr/LeaveActions";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

const row = (label, value) =>
  value ? (
    <div key={label}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  ) : null;

export default function LeaveView({ id }) {
  const base = `/hr/leave-requests/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const [message, setMessage] = useState("");

  const l = data ? leaveOf(data) : null;
  const status = l ? leaveStatus(l.status) : null;

  return (
    <main className="page page-wide">
      <Link href="/hr/leave" className="back-link">
        <span aria-hidden="true">←</span> All leave requests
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

      {l && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{l.employee || l.number}</h1>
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

          <div className="stats">
            {l.days != null && (
              <div className="stat stat-blue">
                <span className="stat-number">{l.days}</span>
                <span className="stat-label">Asked for</span>
              </div>
            )}
            {l.remaining != null && (
              <div className={`stat ${l.remaining <= 0 ? "stat-red" : "stat-blue"}`}>
                <span className="stat-number">{l.remaining}</span>
                <span className="stat-label">Left in this balance</span>
              </div>
            )}
          </div>

          {l.decisionNote && (
            <div className={`next-step${status.stage === "rejected" ? " next-step-red" : ""}`}>
              <strong>{status.stage === "rejected" ? "Why it was not approved:" : "Note:"}</strong> {l.decisionNote}
            </div>
          )}

          <section className="card">
            <h2 className="card-title">Details</h2>
            <dl className="detail-list">
              {row("Who", l.employee)}
              {row("Kind of leave", l.type)}
              {row("First day", l.start && shortDate(l.start))}
              {row("Last day", l.end && shortDate(l.end))}
              {row("Length", daysText(l.days))}
              {row("Decided on", l.decidedAt && shortDate(l.decidedAt))}
              {row("Asked on", l.createdAt && shortDate(l.createdAt))}
            </dl>
            {l.employeeId != null && (
              <Link href={`/hr/employees/${l.employeeId}`} className="btn btn-secondary">
                See their leave days
              </Link>
            )}
          </section>

          <LeaveActions
            stage={status.stage}
            base={base}
            department={l.departmentId}
            subject={`${l.employee || l.number}${l.days != null ? `, ${daysText(l.days, l.unit)}` : ""}`}
            reload={reload}
            onDone={setMessage}
          />
        </>
      )}
    </main>
  );
}