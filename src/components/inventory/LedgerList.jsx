// frontend/src/components/inventory/LedgerList.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { timeAgo } from "@/lib/format";
import { humanize } from "@/lib/tasks";
import { relatedName } from "@/lib/org";
import Button from "@/components/ui/Button";

const PAGE = 15;

// Draft lines have no direction yet, so these kinds are known to take stock out.
const TAKES_OUT = ["issue", "transfer_out"];

function kindOf(r) {
  const t = String(r.movement_type || r.type || "").toLowerCase();
  if (t.includes("receipt")) return "receipt";
  if (t.includes("issue")) return "issue";
  return "";
}

// Which way stock moved. The API's `direction` column is only meaningful for
// adjustments and reversals; receipts and issues are decided by their type.
const PLUS = ["receipt", "opening", "transfer_in", "return"];
const MINUS = ["issue", "transfer_out"];

function entry(r = {}) {
  let n = Math.abs(Number(r.quantity_change ?? r.delta ?? r.quantity));
  const type = String(r.movement_type || "").toLowerCase();
  const isDraft = String(r.status || "").toLowerCase() === "draft";
  let out;
  if (PLUS.includes(type)) out = false;
  else if (MINUS.includes(type)) out = true;
  else out = Number(r.direction) < 0; // adjustment / reversal
  if (r.quantity_change == null && r.delta == null && out) n = -n;
  const shown = Number.isNaN(n) ? "" : (n > 0 ? "+" : "") + n.toLocaleString("en-NG", { maximumFractionDigits: 3 });
  const draft = String(r.status || "").toLowerCase() === "draft";
  return {
    what: humanize(r.movement_type || r.type || r.transaction_type) || (n < 0 ? "Taken out" : "Added"),
    item: r.product_name || relatedName(r, "product"),
    change: shown,
    up: n > 0,
    draft,
    place: r.location_name || relatedName(r, "location"),
    who: r.created_by_name || relatedName(r, "created_by"),
    when: r.posted_at || r.occurred_at || r.created_at || r.date,
    ref: [r.movement_no, r.reason || r.reference].filter(Boolean).join(" · "),
    link: r.movement_id ? `/inventory/movements/${r.movement_id}${kindOf(r) ? `?kind=${kindOf(r)}` : ""}` : null,
  };
}

// "What has happened to this stock", newest first.
export default function LedgerList({ rows, showItem = true }) {
  const [shown, setShown] = useState(PAGE);

  if (!rows || rows.length === 0) return <p className="card-text">Nothing has been recorded yet.</p>;

  return (
    <>
      <ul className="feed">
        {rows.slice(0, shown).map((r, i) => {
          const e = entry(r);
          return (
            <li key={r.id ?? r.movement_id ?? i} className="feed-item">
              <span className="feed-dot" aria-hidden="true" />
              <div className="ledger-body">
                <p className="feed-text">
                  {e.what}
                  {showItem && e.item ? `: ${e.item}` : ""}
                  {e.draft && <span className="status status-blue stock-flag">Not confirmed yet</span>}
                  {e.change && <span className={`ledger-change ${e.up ? "up" : "down"}`}>{e.change}</span>}
                </p>
                <p className="feed-time">
                  {[e.place, e.who, e.ref, e.when ? timeAgo(e.when) : ""].filter(Boolean).join(" · ")}
                </p>
                {e.link && (
                  <Link href={e.link} className="back-link" style={{ fontSize: "1rem" }}>
                    See details or undo →
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {shown < rows.length && (
        <div>
          <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </>
  );
}