// frontend/src/components/tasks/EntityDetails.jsx
import { shortDate } from "@/lib/tasks";
import styles from "./EntityDetails.module.css";

const NUMERIC = new Set(["number", "money", "delta"]);

const isEmpty = (value) => value === null || value === undefined || value === "";
const cx = (...names) => names.filter(Boolean).join(" ");

function show(value, kind) {
  if (isEmpty(value)) return "—";
  if (kind === "date" || kind === "datetime") return shortDate(value);
  if (NUMERIC.has(kind)) {
    const n = Number(value);
    if (Number.isNaN(n)) return String(value);
    return n.toLocaleString("en-GB", {
      minimumFractionDigits: kind === "money" ? 2 : 0,
      maximumFractionDigits: 2,
      // A change in stock reads better as +5 / −3 than as 5 / -3.
      signDisplay: kind === "delta" ? "exceptZero" : "auto",
    });
  }
  return String(value);
}

// Green for an increase, red for a decrease. Only used for "delta" columns.
function tone(kind, value) {
  if (kind !== "delta") return "";
  const n = Number(value);
  if (n > 0) return styles.positive;
  if (n < 0) return styles.negative;
  return "";
}

// The facts (and, where useful, a small table) about the thing being approved.
export default function EntityDetails({ entity }) {
  if (!entity || (!entity.fields?.length && !entity.table)) return null;
  const { fields = [], table } = entity;
  const rows = table?.rows ?? [];

  return (
    <div className={styles.wrap}>
      {fields.length > 0 && (
        <dl className={styles.facts}>
          {fields.map((f) => (
            <div key={f.label} className={cx(styles.fact, f.kind === "money" && styles.factMoney)}>
              <dt>{f.label}</dt>
              <dd className={isEmpty(f.value) ? styles.empty : undefined}>{show(f.value, f.kind)}</dd>
            </div>
          ))}
        </dl>
      )}

      {rows.length > 0 && (
        <section className={styles.section}>
          <div className={styles.head}>
            <h3 className={styles.heading}>{table.title}</h3>
            <span className={styles.count} aria-label={`${rows.length} rows`}>{rows.length}</span>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.srOnly}>{table.title}</caption>
              <thead>
                <tr>
                  {table.columns.map((c) => (
                    <th key={c.key} scope="col" className={NUMERIC.has(c.kind) ? styles.num : undefined}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {table.columns.map((c) => (
                      <td
                        key={c.key}
                        className={cx(
                          NUMERIC.has(c.kind) && styles.num,
                          isEmpty(row[c.key]) && styles.empty,
                          tone(c.kind, row[c.key])
                        )}
                      >
                        {show(row[c.key], c.kind)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {table.note && <p className={styles.note}>{table.note}</p>}
        </section>
      )}
    </div>
  );
}