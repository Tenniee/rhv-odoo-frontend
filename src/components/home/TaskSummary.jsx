// frontend/src/components/home/TaskSummary.jsx
import Link from "next/link";
import Alert from "@/components/ui/Alert";

function Stat({ value, label, tone }) {
  return (
    <div className={`stat stat-${tone}`}>
      <span className="stat-number">{value ?? "–"}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

// "Tasks needing your attention": the most important box on Home.
export default function TaskSummary({ counts, error, loading }) {
  const pending = counts?.pending ?? 0;

  let headline = "Checking your tasks…";
  if (!loading && counts) {
    headline =
      pending === 0
        ? "You have nothing waiting. Well done!"
        : pending === 1
        ? "You have 1 task waiting for you"
        : `You have ${pending} tasks waiting for you`;
  }

  return (
    <section className="card task-summary" aria-labelledby="tasks-heading">
      <h2 className="card-title" id="tasks-heading">
        {headline}
      </h2>

      {error ? (
        <Alert kind="error">{error}</Alert>
      ) : (
        <div className="stats">
          <Stat value={counts?.pending} label="Waiting for you" tone="blue" />
          <Stat value={counts?.overdue} label="Late" tone="red" />
          <Stat value={counts?.completed} label="Done" tone="plain" />
        </div>
      )}

      <Link href="/tasks" className="btn btn-primary">
        Open my tasks <span className="btn-arrow" aria-hidden="true">→</span>
      </Link>
    </section>
  );
}