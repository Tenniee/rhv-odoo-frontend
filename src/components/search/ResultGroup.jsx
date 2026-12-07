// frontend/src/components/search/ResultGroup.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { recordMeta } from "@/config/records";
import { humanize } from "@/lib/tasks";
import Button from "@/components/ui/Button";

const FIRST_SHOWN = 5;

function ResultCard({ item }) {
  const meta = recordMeta(item.record_type);
  const href = meta.href && item.record_id != null ? meta.href(item.record_id) : null;
  const body = (
    <>
      <span className="result-icon" aria-hidden="true">
        {meta.icon}
      </span>
      <span className="result-text">
        <span className="result-label">{item.label || `Record ${item.record_id}`}</span>
        <span className="result-type">{meta.href ? meta.title.replace(/s$/, "") : humanize(item.record_type)}</span>
      </span>
      {href && (
        <span className="result-open" aria-hidden="true">
          Open →
        </span>
      )}
    </>
  );

  return href ? (
    <Link href={href} className="result-card">
      {body}
    </Link>
  ) : (
    <div className="result-card result-card-static">{body}</div>
  );
}

// One heading per kind of record, with the first few results.
// A long list stays short until the person asks for more.
export default function ResultGroup({ group }) {
  const [all, setAll] = useState(false);
  const shown = all ? group.items : group.items.slice(0, FIRST_SHOWN);
  const hidden = group.items.length - shown.length;

  return (
    <section className="home-section" aria-labelledby={`group-${group.key}`}>
      <h2 className="section-title" id={`group-${group.key}`}>
        <span aria-hidden="true">{group.icon} </span>
        {group.title} <span className="group-count">({group.items.length})</span>
      </h2>
      <div className="result-list">
        {shown.map((item, i) => (
          <ResultCard key={`${item.record_type}-${item.record_id ?? i}`} item={item} />
        ))}
      </div>
      {hidden > 0 && (
        <Button variant="secondary" onClick={() => setAll(true)}>
          Show {hidden} more
        </Button>
      )}
    </section>
  );
}