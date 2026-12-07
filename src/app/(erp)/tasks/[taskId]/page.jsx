// frontend/src/app/(erp)/tasks/[taskId]/page.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { decisionMessage, isFinished, normalizeTask, shortDate, statusLabel, statusTone } from "@/lib/tasks";
import DecisionPanel from "@/components/tasks/DecisionPanel";
import ApprovalProgress from "@/components/tasks/ApprovalProgress";
import EntityDetails from "@/components/tasks/EntityDetails";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function TaskDetailPage() {
  const { taskId } = useParams();
  const [raw, setRaw] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRaw(await apiFetch(`/workflows/tasks/${taskId}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    load();
  }, [load]);

  const task = raw ? normalizeTask(raw) : null;
  const status = outcome?.result?.status ?? task?.status;

  return (
    <main className="page page-wide">
      <Link href="/tasks" className="back-link">
        <span aria-hidden="true">←</span> Back to my tasks
      </Link>

      {loading && !task && <div className="skeleton" aria-hidden="true" />}

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      {task && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{task.title}</h1>
            <p>
              <span className={`status status-${statusTone(status)}`}>{statusLabel(status)}</span>
            </p>
          </header>

          <section className="card">
            <h2 className="card-title">What you are being asked to approve</h2>
            {task.concerns && <p className="card-text">{task.concerns}</p>}
            <EntityDetails entity={raw.entity} />
            <dl className="task-facts task-facts-big">
              {task.createdAt && (
                <div>
                  <dt>Started</dt>
                  <dd>{shortDate(task.createdAt)}</dd>
                </div>
              )}
              {task.dueDate && (
                <div>
                  <dt>Please finish by</dt>
                  <dd>{shortDate(task.dueDate)}</dd>
                </div>
              )}
            </dl>
            <p className="task-action">
              <strong>What to do:</strong> {task.action || "Please look at this and decide."}
            </p>
            {task.link && (
              <Link href={task.link} className="btn btn-secondary">
                Open the full details
              </Link>
            )}
          </section>

          {outcome ? (
            <section className="card done-box">
              <Alert kind="success">{decisionMessage(outcome.kind, outcome.result)}</Alert>
              <Link href="/tasks" className="btn btn-primary">
                Back to my tasks <span className="btn-arrow" aria-hidden="true">→</span>
              </Link>
            </section>
          ) : isFinished(task.status) ? (
            <section className="card">
              <h2 className="card-title">Nothing more to do here</h2>
              <p className="card-text">This task is already: {statusLabel(task.status)}.</p>
            </section>
          ) : (
            <DecisionPanel task={task} onDone={(kind, result) => setOutcome({ kind, result })} />
          )}

          <ApprovalProgress instanceId={task.instanceId} />
        </>
      )}
    </main>
  );
}