// frontend/src/config/records.js

// How each kind of record is shown in search results and where it opens.
// `record_type` values are guesses: check them against what GET /search
// really returns and adjust the keys. A type that is not listed here still
// shows up (under "Other records") but is not clickable.
//
// `href` builds the page that opens the record. Some of these pages are built
// in later sections, so a link may not open anything until that page exists.
export const RECORD_TYPES = {
  stock_request: { title: "Supply requests", icon: "📦", href: (id) => `/inventory/requests/${id}` },
  product: { title: "Items", icon: "🏷", href: (id) => `/catalogue/items/${id}` },
  supplier: { title: "Suppliers", icon: "🚚", href: (id) => `/catalogue/suppliers/${id}` },
  employee: { title: "Employees", icon: "👤", href: (id) => `/organisation/employees/${id}` },
  purchase_request: { title: "Purchase requests", icon: "📝", href: (id) => `/procurement/requests/${id}` },
  purchase_order: { title: "Purchase orders", icon: "📄", href: (id) => `/procurement/orders/${id}` },
  bill: { title: "Bills", icon: "🧾", href: (id) => `/finance/bills/${id}` },
  payment: { title: "Payments", icon: "💳", href: (id) => `/finance/payments/${id}` },
  leave_request: { title: "Leave requests", icon: "🌴", href: (id) => `/hr/leave/${id}` },
  department: { title: "Departments", icon: "🏢", href: (id) => `/organisation/departments/${id}` },
  location: { title: "Locations", icon: "📍", href: (id) => `/organisation/locations/${id}` },
  task: { title: "Tasks", icon: "✔", href: (id) => `/tasks/${id}` },
};

export const OTHER_TYPE = { title: "Other records", icon: "📁", href: null };

export function typeKey(recordType) {
  return String(recordType || "").toLowerCase().replace(/[\s-]+/g, "_");
}

export function recordMeta(recordType) {
  return RECORD_TYPES[typeKey(recordType)] || OTHER_TYPE;
}

// Groups a flat list of results by type, in the order above.
// Returns [{ key, title, icon, items }, ...]
export function groupResults(results) {
  const groups = new Map();
  for (const r of results || []) {
    const key = RECORD_TYPES[typeKey(r.record_type)] ? typeKey(r.record_type) : "other";
    if (!groups.has(key)) {
      const meta = key === "other" ? OTHER_TYPE : RECORD_TYPES[key];
      groups.set(key, { key, title: meta.title, icon: meta.icon, items: [] });
    }
    groups.get(key).items.push(r);
  }
  const order = [...Object.keys(RECORD_TYPES), "other"];
  return order.filter((k) => groups.has(k)).map((k) => groups.get(k));
}