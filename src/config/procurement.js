// frontend/src/config/procurement.js

// The boxes for recording a supplier's quote. Rename a `key` here if your
// API uses a different field name. See config/organisation.js for what the
// options mean.
export const QUOTE_FIELDS = [
  { key: "supplier_id", label: "Which supplier?", type: "select", optionsFrom: "/suppliers", required: true },
  { key: "total_amount", label: "Total price quoted (₦)", type: "number", required: true },
  {
    key: "delivery_days",
    label: "How many days to deliver?",
    type: "number",
    hint: "Optional.",
  },
  { key: "notes", label: "Notes", type: "textarea", hint: "Optional. For example: price is valid for 7 days." },
];