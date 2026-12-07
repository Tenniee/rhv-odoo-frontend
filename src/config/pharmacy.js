// frontend/src/config/pharmacy.js

export const PHARMACY_REPORTS = [
  { key: "dispensing", icon: "💊", title: "Dispensing", text: "What was given out, to patients and wards", filters: ["department", "location", "dates"] },
  { key: "returns", icon: "↩", title: "Returns", text: "What came back, and what happened to it", filters: ["location", "dates"] },
  { key: "expiry", icon: "⏳", title: "Expiry", text: "Items close to or past their expiry date", filters: ["location"] },
];