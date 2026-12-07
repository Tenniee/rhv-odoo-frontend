// frontend/src/lib/analytics.js
import { itemsOf } from "@/lib/org";
import { humanize, shortDate } from "@/lib/tasks";

export const AREAS = [
  { key: "inventory", icon: "📦", title: "Store and stock", text: "Stock levels and movement" },
  { key: "procurement", icon: "🛒", title: "Purchasing", text: "Requests, orders and deliveries" },
  { key: "finance", icon: "💰", title: "Finance", text: "Money in and money out" },
  { key: "pharmacy", icon: "💊", title: "Pharmacy", text: "Dispensing and returns" },
  { key: "hr", icon: "🌴", title: "Staff and leave", text: "Headcount and leave" },
];

const MONEY_WORDS = /amount|total_value|value|revenue|expense|spend|spent|cost|price|payable|balance|sales|paid|budget/i;
const NOT_MONEY = /count|number|percent|rate|days|qty|quantity|items|rows/i;
export const isMoneyKey = (k) => MONEY_WORDS.test(k) && !NOT_MONEY.test(k);

// Format one value for a table cell or number box.
export function cell(k, v) {
  if (v == null || v === "") return "–";
  if (typeof v === "number") return isMoneyKey(k) ? new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(v) : new Intl.NumberFormat("en-NG").format(v);
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) && /date|_at$|day/i.test(k)) return shortDate(v);
  if (typeof v === "object") return v.name || v.full_name || v.label || "–";
  return String(v);
}

const hidden = (k) => k === "id" || k.endsWith("_id") || k.startsWith("_");

// Turn whatever the API sends ({items}, or named sections like {inventory, workforce})
// into plain sections: number boxes and tables. Nothing needs configuring.
export function sectionsOf(data, areaTitle = "Summary") {
  const out = [];
  const walk = (obj, title, depth) => {
    if (Array.isArray(obj)) {
      const rows = obj.filter((r) => r && typeof r === "object" && !Array.isArray(r));
      if (rows.length) out.push({ title, stats: [], rows });
      return;
    }
    if (!obj || typeof obj !== "object") return;
    const stats = [];
    const nested = [];
    for (const [k, v] of Object.entries(obj)) {
      if (hidden(k)) continue;
      if (typeof v === "number") stats.push({ k, v });
      else if (Array.isArray(v) || (v && typeof v === "object" && depth < 2)) nested.push([k, v]);
    }
    if (stats.length) out.push({ title, stats, rows: [] });
    for (const [k, v] of nested) walk(v, k === "items" || k === "results" || k === "data" ? title : humanize(k), depth + 1);
  };
  if (Array.isArray(data)) walk(itemsOf(data), areaTitle, 0);
  else walk(data, areaTitle, 0);
  return out;
}

export function columnsOf(rows) {
  const first = rows[0] || {};
  return Object.keys(first).filter((k) => !hidden(k) && (typeof first[k] !== "object" || first[k] === null || first[k].name));
}

export { humanize };