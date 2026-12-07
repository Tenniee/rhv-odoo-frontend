// frontend/src/components/tasks/TaskCard.jsx
import Link from "next/link";
import { normalizeTask, statusLabel, statusTone, shortDate } from "@/lib/tasks";

// One task = one card: what it is about, its status, what to do.
export default function TaskCard({ task }) {
  const t = normalizeTask(task);

  return (
    <Link href={`/tasks/${t.id}`} className="task-card">
      <div className="task-card-top">
        <h3 className="task-card-title">{t.title}</h3>
        <span className={`status status-${statusTone(t.status)}`}>{statusLabel(t.status)}</span>
      </div>

      {t.concerns && <p className="task-line">{t.concerns}</p>}

      <dl className="task-facts">
        {t.createdAt && (
          <div>
            <dt>Started</dt>
            <dd>{shortDate(t.createdAt)}</dd>
          </div>
        )}
        {t.dueDate && (
          <div>
            <dt>Please finish by</dt>
            <dd>{shortDate(t.dueDate)}</dd>
          </div>
        )}
      </dl>

      <p className="task-action">
        <strong>What to do:</strong> {t.action || "Please look at this and decide."}
      </p>

      <span className="task-open">
        Open <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}