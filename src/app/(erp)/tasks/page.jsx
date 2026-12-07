// frontend/src/app/(erp)/tasks/page.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { listFrom } from "@/lib/tasks";
import TaskCard from "@/components/tasks/TaskCard";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// The server returns one status at a time (GET /workflows/tasks/my?status=...).
const DONE_STATUSES = ["approved", "rejected"];

export default function MyTasksPage() {
  const [waiting, setWaiting] = useState([]);
  const [finished, setFinished] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("waiting");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pending, ...done] = await Promise.all([
        apiFetch("/workflows/tasks/my?status=pending"),
        ...DONE_STATUSES.map((s) => apiFetch(`/workflows/tasks/my?status=${s}`)),
      ]);
      setWaiting(listFrom(pending));
      setFinished(done.flatMap(listFrom));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = tab === "waiting" ? waiting : finished;

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">My tasks</h1>
        <p className="home-date">Things that are waiting for you to look at and decide.</p>
      </header>

      <div className="tabs" role="tablist" aria-label="Which tasks to show">
        <button type="button" role="tab" aria-selected={tab === "waiting"} className={`tab ${tab === "waiting" ? "tab-on" : ""}`} onClick={() => setTab("waiting")}>
          Waiting for you <span className="tab-count">{waiting.length}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === "finished"} className={`tab ${tab === "finished" ? "tab-on" : ""}`} onClick={() => setTab("finished")}>
          Finished <span className="tab-count">{finished.length}</span>
        </button>
      </div>

      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button onClick={load} variant="secondary">
            Try again
          </Button>
        </div>
      )}

      {loading && !error && (
        <>
          <div className="skeleton" aria-hidden="true" />
          <div className="skeleton" aria-hidden="true" />
        </>
      )}

      {!loading && !error && shown.length === 0 && (
        <div className="card">
          <h2 className="card-title">{tab === "waiting" ? "Nothing is waiting for you 🎉" : "No finished tasks yet"}</h2>
          <p className="card-text">{tab === "waiting" ? "When someone sends you something to approve, it will appear here." : "Tasks you have dealt with will be listed here."}</p>
        </div>
      )}

      {!loading && !error && (
        <div className="task-list">
          {shown.map((t) => (
            <TaskCard key={t.task_id} task={t} />
          ))}
        </div>
      )}
    </main>
  );
}
