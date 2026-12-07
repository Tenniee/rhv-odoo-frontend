// frontend/src/components/inventory/StockCard.jsx
import Link from "next/link";
import { expiryInfo, qtyText, stockRow } from "@/lib/inventory";
import { shortDate } from "@/lib/tasks";

// One stock line: item name, how much, where, and expiry if it matters.
export default function StockCard({ row, href }) {
  const s = stockRow(row);
  const expiry = expiryInfo(s.expiry);

  const body = (
    <>
      <span className="result-icon" aria-hidden="true">
        🧴
      </span>
      <span className="result-text">
        <span className="result-label">{s.name}</span>
        <span className="result-type">
          {[s.location, s.batch ? `Batch ${s.batch}` : "", s.expiry ? `Expires ${shortDate(s.expiry)}` : ""]
            .filter(Boolean)
            .join(" · ")}
        </span>
        {s.reserved > 0 && s.available != null && (
          <span className="result-type">
            {qtyText(s.available, s.unit)} free · {qtyText(s.reserved, s.unit)} promised to requests
          </span>
        )}
        {s.low && (
          <span className="status status-red stock-flag">
            Running low{s.reorderPoint != null ? ` (order more at ${qtyText(s.reorderPoint, s.unit)})` : ""}
          </span>
        )}
        {expiry?.urgent && <span className="status status-red stock-flag">{expiry.text}</span>}
      </span>
      <span className="stock-qty">{qtyText(s.quantity, s.unit)}</span>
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