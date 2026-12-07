// frontend/src/components/analytics/AnalyticsView.jsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { apiDownload, apiFetch } from "@/lib/api";
import { cell, columnsOf, humanize, isMoneyKey, sectionsOf } from "@/lib/analytics";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

// A read-only report page: a date range, number boxes, and tables.
//   endpoint  e.g. /analytics/finance
//   exportName  the {report_name} for the CSV download (optional)
export default function AnalyticsView({ endpoint, title, exportName, dates = true }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const query = () => {
    const p = new URLSearchParams();
    if (from) p.set("date_from", from);
    if (to) p.set("date_to", to);
    return p.toString() ? `?${p}` : "";
  };

  const run = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await apiFetch(`${endpoint}${query()}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, from, to]);

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  async function download() {
    setDownloading(true);
    setError("");
    try {
      await apiDownload(`/analytics/exports/${exportName}${query()}`, `${exportName}.csv`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  const sections = data ? sectionsOf(data, title) : [];

  return (
    <>
      {dates && (
        <form
          className="card form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <TextField label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <TextField label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <div className="decision-buttons">
            <Button type="submit" loading={loading} loadingText="Loading…">
              Show
            </Button>
            {exportName && (
              <Button variant="secondary" onClick={download} loading={downloading} loadingText="Downloading…">
                Download as a spreadsheet
              </Button>
            )}
          </div>
        </form>
      )}
      {!dates && exportName && (
        <div>
          <Button variant="secondary" onClick={download} loading={downloading} loadingText="Downloading…">
            Download as a spreadsheet
          </Button>
        </div>
      )}

      <Alert kind="error">{error}</Alert>
      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      {data && sections.length === 0 && !error && (
        <div className="card">
          <h2 className="card-title">Nothing to show</h2>
          <p className="card-text">There is nothing for these dates. Try a wider range.</p>
        </div>
      )}

      {sections.map((s, i) => {
        const cols = s.rows.length ? columnsOf(s.rows) : [];
        return (
          <section key={i} className="card">
            <h2 className="card-title">{s.title}</h2>
            {s.stats.length > 0 && (
              <div className="stats">
                {s.stats.map(({ k, v }) => (
                  <div key={k} className="stat stat-blue">
                    <span className="stat-number">{cell(k, v)}</span>
                    <span className="stat-label">{humanize(k)}</span>
                  </div>
                ))}
              </div>
            )}
            {s.rows.length > 0 && (
              <table className="compare">
                <thead>
                  <tr>
                    {cols.map((c) => (
                      <th key={c}>{humanize(c.replace(/_name$/, ""))}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.rows.slice(0, 50).map((r, n) => (
                    <tr key={r.id ?? n}>
                      {cols.map((c, j) => (
                        <td key={c} data-label={humanize(c.replace(/_name$/, ""))}>
                          {j === 0 && !isMoneyKey(c) && typeof r[c] !== "number" ? <strong>{cell(c, r[c])}</strong> : cell(c, r[c])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {s.rows.length > 50 && <p className="card-text">Showing the first 50. Download the spreadsheet to see them all.</p>}
          </section>
        );
      })}
    </>
  );
}