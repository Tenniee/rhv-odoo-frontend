// frontend/src/components/requests/RequestView.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { qtyText } from "@/lib/inventory";
import { requestStatus } from "@/lib/requests";
import { stockRequestOf } from "@/lib/stockRequests";
import { useOptions } from "@/lib/useOptions";
import { shortDate } from "@/lib/tasks";
import { useGet } from "@/lib/useGet";
import StockRequestForm from "@/components/requests/StockRequestForm";
import RequestActions from "@/components/requests/RequestActions";
import AvailabilityPanel from "@/components/requests/AvailabilityPanel";
import HistoryPanel from "@/components/requests/HistoryPanel";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

// One supply request: where it is up to, what happens next, and the buttons.
export default function RequestView({ id }) {
  const { data, loading, error, reload } = useGet(`/stock-requests/${id}`);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);

  const departments = useOptions("/departments?limit=100");
  const r = data ? stockRequestOf(data) : null;
  const departmentName = r ? departments.options.find((o) => String(o.id) === String(r.departmentId))?.label : "";
  const status = r ? requestStatus(r.status, r.remainingCount) : null;

  async function saveEdits({ lines }) {
    await apiFetch(`/stock-requests/${id}/lines`, { method: "PUT", body: { lines } });
    setEditing(false);
    setMessage("Your changes have been saved.");
    await reload();
  }

  return (
    <main className="page page-wide">
      <Link href="/inventory/requests" className="back-link">
        <span aria-hidden="true">←</span> All requests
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

      {r && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{r.number}</h1>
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

          {editing ? (
            <section className="card">
              <h2 className="card-title">Change your request</h2>
              <StockRequestForm
                initial={r}
                submitLabel="Save changes"
                savingLabel="Saving…"
                onSubmit={saveEdits}
                onCancel={() => setEditing(false)}
              />
            </section>
          ) : (
            <>
              <section className="card">
                <h2 className="card-title">Details</h2>
                <dl className="detail-list">
                  {departmentName && (
                    <div>
                      <dt>Department</dt>
                      <dd>{departmentName}</dd>
                    </div>
                  )}
                  {r.createdAt && (
                    <div>
                      <dt>Date</dt>
                      <dd>{shortDate(r.createdAt)}</dd>
                    </div>
                  )}
                </dl>

                <h3 className="section-title" style={{ fontSize: "1.25rem" }}>
                  Items
                </h3>
                {r.lines.length === 0 ? (
                  <p className="card-text">No items on this request yet.</p>
                ) : (
                  <ul className="review-lines">
                    {r.lines.map((l, i) => (
                      <li key={l.id ?? i}>
                        <span className="result-label">{l.name}</span>
                        <span className="stock-qty">{qtyText(l.requested, l.unit)}</span>
                        {l.approved != null && (
                          <span className="result-type">
                            {[
                              `Approved: ${qtyText(l.approved, l.unit)}`,
                              l.issued > 0 ? `Given out: ${qtyText(l.issued, l.unit)}` : "",
                              l.issued > 0 ? (l.remaining > 0 ? `Still to give: ${qtyText(l.remaining, l.unit)}` : "Complete") : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {status.stage === "draft" && (
                  <div>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setMessage("");
                        setEditing(true);
                      }}
                    >
                      Change items or details
                    </Button>
                  </div>
                )}
              </section>

              <RequestActions request={r} id={id} reload={reload} onDone={setMessage} />

              {["draft", "pending", "approved", "partial"].includes(status.stage) && <AvailabilityPanel id={id} />}
              <HistoryPanel id={id} />
            </>
          )}
        </>
      )}
    </main>
  );
}