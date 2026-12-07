// frontend/src/components/home/RecentActivity.jsx
import Alert from "@/components/ui/Alert";
import { timeAgo } from "@/lib/format";

// The API may name these fields differently, so we try the likely ones.
function textOf(item) {
  return (
    item?.description || item?.message || item?.summary || item?.label || item?.action || "Activity"
  );
}
function whenOf(item) {
  return item?.created_at || item?.timestamp || item?.occurred_at || item?.date;
}

export default function RecentActivity({ items, error, loading }) {
  const shown = (items || []).slice(0, 6);

  return (
    <section className="card" aria-labelledby="activity-heading">
      <h2 className="card-title" id="activity-heading">
        What has happened lately
      </h2>

      {error ? (
        <Alert kind="error">{error}</Alert>
      ) : loading ? (
        <p className="card-text">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="card-text">Nothing new yet. Your recent activity will show here.</p>
      ) : (
        <ul className="feed">
          {shown.map((item, i) => (
            <li key={item?.id ?? i} className="feed-item">
              <span className="feed-dot" aria-hidden="true" />
              <div>
                <p className="feed-text">{textOf(item)}</p>
                <p className="feed-time">{timeAgo(whenOf(item))}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}