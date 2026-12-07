// frontend/src/config/catalogue.js
import { relatedName } from "@/lib/org";

// The boxes on the Items, suppliers, categories and units forms.
// `key` is the field name the backend expects. See config/organisation.js
// for what required / type / optionsFrom / view mean. Extra here:
//   options      fixed choices for a "select": [{ id, label }]
//   createOnly   shown when adding, not when editing

export const PRODUCT_FIELDS = [
  { key: "name", label: "Item name", required: true, hint: "For example: Surgical gloves (medium)" },
  { key: "sku", label: "Item code", hint: "Optional. The code printed on the item. Leave it empty and the system makes one." },
  {
    key: "category_id",
    label: "Category",
    type: "select",
    optionsFrom: "/product-categories",
    view: (r) => relatedName(r, "category"),
  },
  {
    key: "base_unit_id",
    label: "Main unit",
    type: "select",
    optionsFrom: "/units",
    hint: "How one item is counted, for example Tablet, Pair or Bottle. It cannot be changed later.",
    required: true,
    createOnly: true,
    view: (r) => r.base_unit_code || relatedName(r, "unit"),
  },
  {
    key: "is_stockable",
    label: "Do we keep it in stock?",
    type: "select",
    options: [
      { id: true, label: "Yes, count it in stock" },
      { id: false, label: "No, it is not counted" },
    ],
    hint: "Most items are counted. Choose No for things like services.",
    view: (r) => (r.is_stockable === false ? "No" : "Yes"),
  },
  {
    key: "batch_tracking",
    label: "Track batches for this item?",
    type: "select",
    options: [
      { id: "none", label: "No batch tracking" },
      { id: "batch", label: "Record a batch number when receiving" },
      { id: "expiry", label: "Record a batch number and expiry date when receiving" },
    ],
    hint: "Medicines and other expiry-sensitive items should usually use batch and expiry tracking.",
    view: (r) => ({ none: "No batches", batch: "Batch number required", expiry: "Batch and expiry required" }[r.batch_tracking] || "No batches"),
  },
  { key: "description", label: "Notes", type: "textarea" },
];

export const SUPPLIER_FIELDS = [
  { key: "name", label: "Supplier name", required: true },
  { key: "phone", label: "Phone number", type: "tel" },
  { key: "email", label: "Email address", type: "email" },
  { key: "tax_id", label: "Tax number (TIN)", hint: "Optional." },
  { key: "address", label: "Address", type: "textarea" },
];

export const CATEGORY_FIELDS = [
  { key: "name", label: "Category name", required: true, hint: "For example: Medicines or Cleaning supplies" },
  {
    key: "parent_id",
    label: "Part of a bigger group?",
    type: "select",
    optionsFrom: "/product-categories",
    hint: "Optional. For example, put “Antibiotics” inside “Medicines”.",
  },
];

export const UNIT_FIELDS = [
  { key: "name", label: "Unit name", required: true, hint: "For example: Box" },
  { key: "code", label: "Short form", required: true, hint: "For example: BX. It must be different for every unit." },
  { key: "dimension", label: "What does it measure?", required: true, hint: "One word, for example: count, weight or volume." },
];

// "1 Box = 24 Tablets". The main unit is filled in for you.
export const CONVERSION_FIELDS = [
  { key: "from_unit_id", label: "Other unit (for example Box)", type: "select", optionsFrom: "/units", required: true },
  {
    key: "factor",
    label: "How many of the main unit are in it?",
    type: "number",
    required: true,
    hint: "For example: type 24 if one box holds 24 tablets.",
  },
];

// When to order more of an item, for one location.
export const POLICY_FIELDS = [
  {
    key: "reorder_point",
    label: "Order more when stock falls to",
    type: "number",
    required: true,
    hint: "A number, in the item’s main unit.",
  },
  { key: "reorder_quantity", label: "Usual amount to order", type: "number", hint: "Optional." },
];

export const PRICE_FIELDS = [
  { key: "supplier_id", label: "Supplier", type: "select", optionsFrom: "/suppliers?limit=100", required: true },
  { key: "quoted_unit_price", label: "Price quoted (₦) for one main unit", type: "number", required: true },
  { key: "supplier_product_ref", label: "The supplier’s own code for it", hint: "Optional." },
];
