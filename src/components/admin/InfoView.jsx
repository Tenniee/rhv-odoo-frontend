// frontend/src/components/admin/InfoView.jsx
"use client";

import { useGet } from "@/lib/useGet";
import { columnsOf, humanize } from "@/lib/analytics";
import { shortDate } from "@/lib/tasks";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

const GOOD = /^(ok|healthy|ready|up|connected|active|enabled|true)$/i;
const BAD = /^(error|failed|down|unhealthy|disconnected|disabled|false)$/i;

function show(k, v) {
  if (v == null || v === "") return "–";
  if (typeof v === "boolean") return v ? "✓ Yes" : "✗ No";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) return shortDate(v);
  if (typeof v === "string" && GOOD.test(v)) return `✓ ${humanize(v)}`;
  if (typeof v === "string" && BAD.test(v)) return `✗ ${humanize(v)}`;
  if (typeof v === "object") return v.name || v.label || JSON.stringify(v);
  return String(v);
}

function Block({ title, obj }) {
  const entries = Object.entries(obj).filter(([k]) => k !== "id" && !k.endsWith("_id"));
  const simple = entries.filter(([, v]) => v == null || typeof v !== "object");
  const arrays = entries.filter(([, v]) => Array.isArray(v));
  const nested = entries.filter(([, v]) => v && typeof v === "object" && !Array.isArray(v));
  return (
    <section className="card">
      {title && <h2 className="card-title">{title}</h2>}
      {simple.length > 0 && (
        <dl className="detail-list">
          {simple.map(([k, v]) => (
            <div key={k}>
              <dt>{humanize(k)}</dt>
              <dd className={BAD.test(String(v)) ? "diff-flag" : ""}>{show(k, v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {arrays.map(([k, rows]) => {
        const objs = rows.filter((r) => r && typeof r === "object");
        if (!objs.length) return rows.length ? <p key={k} className="card-text"><strong>{humanize(k)}:</strong> {rows.join(", ")}</p> : null;
        const cols = columnsOf(objs);
        return (
          <div key={k}>
            <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
              {humanize(k)}
            </h3>
            <table className="compare">
              <thead>
                <tr>
                  {cols.map((c) => (
                    <th key={c}>{humanize(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {objs.map((r, i) => (
                  <tr key={r.id ?? i}>
                    {cols.map((c, j) => (
                      <td key={c} data-label={humanize(c)}>
                        {j === 0 ? <strong>{show(c, r[c])}</strong> : show(c, r[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      {nested.map(([k, v]) => (
        <Block key={k} title={humanize(k)} obj={v} />
      ))}
    </section>
  );
}

// Shows any record or status page as plain labelled rows and tables.
export default function InfoView({ endpoint, empty = "Nothing to show." }) {
  const { data, loading, error, reload } = useGet(endpoint);
  const obj = Array.isArray(data) ? { items: data } : data && typeof data === "object" ? data : null;
  return (
    <>
      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {obj && Object.keys(obj).length === 0 && <div className="card"><p className="card-text">{empty}</p></div>}
      {obj && Object.keys(obj).length > 0 && <Block obj={obj} />}
    </>
  );
}