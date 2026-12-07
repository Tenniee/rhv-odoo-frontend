// frontend/src/components/imports/BatchView.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { apiDownload, apiFetch } from "@/lib/api";
import { batchOf, errorsOf, importStatus } from "@/lib/imports";
import { itemsOf } from "@/lib/org";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextArea from "@/components/ui/TextArea";

// One upload: where it is up to, what it created, what went wrong, and
// (when allowed) a way to undo it. A reversed batch stays visible.
export default function BatchView({ id }) {
  const base = `/imports/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const errs = useGet(`${base}/errors`);
  const [message, setMessage] = useState("");
  const [undoing, setUndoing] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const b = data ? batchOf(data) : null;
  const st = b ? importStatus(b.status, b.waitingApproval) : null;
  const problems = errorsOf(errs.data);
  const isEmployees = b && /employee/i.test(b.type || "");
  const canUndo = b && st.stage === "done" && b.canReverse !== false && !isEmployees;
  const canApply = b && ["confirmed", "approved"].includes(b.status);

  async function reverse() {
    if (saving) return;
    if (!reason.trim()) return setActionError("Please write a short reason before you undo this.");
    setSaving(true);
    setActionError("");
    try {
      const res = await apiFetch(`${base}/reverse`, { method: "POST", body: { reason: reason.trim() } });
      setMessage(res?.message || "Done. This upload has been undone.");
      setUndoing(false);
      setReason("");
      await reload();
    } catch (err) {
      // For example: the effect was already used somewhere else.
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function downloadErrors() {
    setDownloading(true);
    setActionError("");
    try {
      await apiDownload(`${base}/errors/download`, `upload-${id}-problems.csv`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  async function applyBatch() {
    if (saving) return;
    setSaving(true);
    setActionError("");
    try {
      const result = await apiFetch(`${base}/process`, { method: "POST" });
      setMessage(result?.next_action || "The whole upload was applied successfully.");
      await reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page page-wide">
      <Link href="/uploads/history" className="back-link">
        <span aria-hidden="true">←</span> Earlier uploads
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

      {b && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{b.typeLabel}</h1>
            <p>
              <span className={`status status-${st.tone}`}>{st.label}</span>
            </p>
          </header>
          {st.next && (
            <div className="next-step">
              <strong>What happens next:</strong> {st.next}
            </div>
          )}
          <Alert kind="success">{message}</Alert>
          <Alert kind="error">{actionError}</Alert>

          {canApply && (
            <section className="card">
              <h2 className="card-title">Apply this whole upload</h2>
              <p className="card-text">
                {b.status === "approved"
                  ? "The upload has one approval. Apply all of its checked rows together; Finance entries and their journals are recorded in the same operation."
                  : "All rows passed review. Apply the upload to create its records together."}
              </p>
              <Button onClick={applyBatch} loading={saving} loadingText="Applying…">
                Apply all rows
              </Button>
            </section>
          )}

          <section className="card">
            <h2 className="card-title">Details</h2>
            <dl className="detail-list">
              {b.file && (
                <div>
                  <dt>File</dt>
                  <dd>{b.file}</dd>
                </div>
              )}
              {b.totalRows != null && (
                <div>
                  <dt>Rows</dt>
                  <dd>{b.totalRows}</dd>
                </div>
              )}
              {b.badRows != null && (
                <div>
                  <dt>Rows with problems</dt>
                  <dd>{b.badRows}</dd>
                </div>
              )}
              {b.by && (
                <div>
                  <dt>Uploaded by</dt>
                  <dd>{b.by}</dd>
                </div>
              )}
              {b.createdAt && (
                <div>
                  <dt>Date</dt>
                  <dd>{shortDate(b.createdAt)}</dd>
                </div>
              )}
            </dl>
          </section>

          {b.created.length > 0 && (
            <section className="card">
              <h2 className="card-title">What was created</h2>
              <ul className="review-lines">
                {b.created.slice(0, 50).map((r, i) => (
                  <li key={r.id ?? i}>
                    <span className="result-label">{r.name || r.label || r.number || r.description || `Record ${r.id ?? i + 1}`}</span>
                    {r.type && <span className="result-type">{r.type}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {problems.length > 0 && (
            <section className="card">
              <h2 className="card-title">Rows with problems</h2>
              <ul className="review-lines">
                {problems.slice(0, 30).map((e) => (
                  <li key={e.key}>
                    <span className="result-label">{e.row != null ? `Row ${e.row}` : "Row"}{e.field ? `: ${e.field}` : ""}</span>
                    <span className="diff-flag">{e.message}</span>
                  </li>
                ))}
              </ul>
              <div>
                <Button variant="secondary" onClick={downloadErrors} loading={downloading} loadingText="Downloading…">
                  Download the rows with problems
                </Button>
              </div>
            </section>
          )}

          {isEmployees && st.stage === "done" && (
            <section className="card">
              <h2 className="card-title">Made a mistake?</h2>
              <p className="card-text">Staff uploads cannot be undone automatically. Please ask for a reviewed correction.</p>
            </section>
          )}

          {canUndo && (
            <section className="card">
              <h2 className="card-title">Made a mistake?</h2>
              {!undoing ? (
                <>
                  <p className="card-text">You can undo this upload. Some uploads cannot be undone once the records have been used elsewhere. We will tell you if so.</p>
                  <div>
                    <Button variant="secondary" onClick={() => { setMessage(""); setUndoing(true); }}>
                      Undo this upload
                    </Button>
                  </div>
                </>
              ) : (
                <div className="review-box form-stack">
                  <p className="card-text">Everything this upload created will be taken away.</p>
                  <TextArea label="Why? (needed)" value={reason} onChange={(e) => setReason(e.target.value)} disabled={saving} />
                  <Alert kind="error">{actionError}</Alert>
                  <div className="decision-buttons">
                    <Button onClick={reverse} loading={saving} loadingText="Undoing…">
                      Yes, undo it
                    </Button>
                    <Button variant="secondary" onClick={() => setUndoing(false)} disabled={saving}>
                      Go back
                    </Button>
                  </div>
                </div>
              )}
            </section>
          )}
          {!undoing && <Alert kind="error">{actionError}</Alert>}
        </>
      )}
    </main>
  );
}
