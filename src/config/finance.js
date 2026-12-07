// frontend/src/config/finance.js

// Everything that differs between the Finance pages lives here, so one set of
// screens (list, add, detail) can serve all of them. Rename a `key` to match
// your API. See config/organisation.js for what the field options mean.
//
//   path        the address after /finance/
//   fields      the boxes on the add form (and on edit)
//   editable    which statuses allow "Edit details" (true = always)
//   byStatus    which buttons to offer at each status (the API's own list wins if it sends one)
//   alloc       lets the record be allocated to others (payments, credits, cash receipts)
//   refund      lets the record be refunded (credits)

const DATE = (key, label, extra = {}) => ({ key, label, type: "date", ...extra });
const MONEY = (key, label, extra = {}) => ({ key, label, type: "number", ...extra });
const SUPPLIER = (required = false) => ({ key: "supplier_id", label: "Which supplier?", type: "select", optionsFrom: "/suppliers", required });
const PERIOD = { key: "finance_period_id", label: "Which finance period?", type: "select", optionsFrom: "/finance/periods", hint: "Optional." };
const DEPARTMENT = { key: "department_id", label: "Which department?", type: "select", optionsFrom: "/departments", hint: "Optional." };

export const FINANCE_KINDS = {
  bills: {
    path: "bills",
    title: "Bills",
    one: "bill",
    icon: "🧾",
    add: "Record a bill",
    intro: "Supplier invoices we need to pay.",
    addIntro: "Type what is on the supplier's invoice. It is saved as a draft first.",
    custom: "bill", // created with its own form, because a bill has item lines
    fields: [],
    editFields: [
      DATE("bill_date", "Invoice date"),
      DATE("due_date", "Pay by", { hint: "Optional." }),
      { key: "reason", label: "Why are you changing it?", required: true, hint: "This is kept in the record." },
    ],
    editable: ["draft"],
    byStatus: {
      draft: ["submit"],
      submitted: ["match", "approve-exception"],
      matched: ["approve", "approve-exception"],
    },
  },
  payments: {
    path: "payments",
    title: "Payments",
    one: "payment",
    icon: "💳",
    add: "Record a payment",
    intro: "Money we have paid to suppliers.",
    addIntro: "Record a payment you made. Afterwards you can say which bills it pays.",
    fields: [
      SUPPLIER(true),
      { key: "payment_reference", label: "Payment reference", required: true, hint: "A transfer or cheque number. It must be different for every payment." },
      MONEY("amount", "Amount paid (₦)", { required: true }),
      DATE("paid_at", "Date paid", { required: true }),
    ],
    editable: [],
    byStatus: { recorded: ["reverse"] },
    alloc: { targetPath: "/finance/bills", targetKind: "bills", targetKey: "bill_id", reversible: true, targetLabel: "Which bill does it pay?", noun: "bill", verb: "Pay" },
  },
  credits: {
    path: "credits",
    title: "Supplier credits",
    one: "credit",
    icon: "↩",
    add: "Record a credit",
    intro: "Money a supplier owes back to us, for example for returned goods.",
    addIntro: "Record the credit note from the supplier. Afterwards you can use it against a bill or record a refund.",
    fields: [
      SUPPLIER(true),
      { key: "credit_reference", label: "Credit note number", required: true },
      MONEY("original_amount", "Credit amount (₦)", { required: true }),
    ],
    editable: [],
    byStatus: {},
    alloc: { targetPath: "/finance/bills", targetKind: "bills", targetKey: "bill_id", targetLabel: "Which bill should it reduce?", noun: "bill", verb: "Use" },
    refund: true,
  },
  revenue: {
    path: "revenue",
    title: "Revenue",
    one: "revenue entry",
    icon: "📈",
    add: "Record revenue",
    intro: "Money earned. Posted entries and approved uploads create their accounting journals automatically.",
    addIntro: "Record income. Finance can choose how it was received and which department and service earned it.",
    fields: [
      { key: "description", label: "What is it for?", required: true },
      MONEY("amount", "Amount (₦)", { required: true }),
      DATE("recognized_on", "Date earned", { required: true }),
      DEPARTMENT,
      { key: "service_key", label: "Service type", type: "select", options: [
        { id: "general", label: "General revenue" }, { id: "outpatient", label: "Outpatient" },
        { id: "inpatient", label: "Inpatient" },
      ], hint: "The system uses this with the department to choose the revenue account." },
      { key: "revenue_source", label: "How was it received?", type: "select", required: true, options: [
        { id: "cash", label: "Cash" }, { id: "bank", label: "Bank" }, { id: "credit", label: "Not received yet" },
      ] },
      PERIOD,
      { key: "reference", label: "Reference", hint: "Optional." },
    ],
    editable: [],
    byStatus: { draft: ["post"], posted: ["reverse"] },
  },
  "cash-receipts": {
    path: "cash-receipts",
    title: "Cash received",
    one: "cash receipt",
    icon: "💵",
    add: "Record cash received",
    intro: "Money that has come in. You can say which revenue it settles.",
    addIntro: "Record money received. Afterwards you can say which revenue it settles.",
    fields: [
      { key: "receipt_reference", label: "Receipt number or reference", required: true },
      MONEY("amount", "Amount received (₦)", { required: true }),
      DATE("received_at", "Date received", { required: true }),
      { key: "payment_source", label: "Where was the money received?", type: "select", required: true, options: [
        { id: "cash", label: "Cash" }, { id: "bank", label: "Bank" },
      ] },
    ],
    editable: [],
    byStatus: {},
    alloc: { targetPath: "/finance/revenue", targetKind: "revenue", targetKey: "revenue_entry_id", targetLabel: "Which revenue does it settle?", noun: "revenue entry", verb: "Settle" },
  },
  expenses: {
    path: "expenses",
    title: "Expenses",
    one: "expense",
    icon: "🧮",
    add: "Record an expense",
    intro: "Money spent. Entries from an approved upload and their journals are recorded together.",
    addIntro: "Record money spent. It is saved as a draft first.",
    fields: [
      { key: "description", label: "What was it for?", required: true },
      MONEY("amount", "Amount (₦)", { required: true }),
      DATE("incurred_on", "Date spent", { required: true }),
      DEPARTMENT,
      PERIOD,
      { key: "reference", label: "Receipt number", hint: "Optional." },
    ],
    editable: [],
    byStatus: { draft: ["submit"], submitted: ["approve"], approved: ["reverse"] },
  },
  budgets: {
    path: "budgets",
    title: "Budgets",
    one: "budget",
    icon: "🎯",
    add: "New budget",
    intro: "How much each department plans to spend.",
    addIntro: "Choose a department and an open period, then add an amount for each category.",
    custom: "budget", // created with its own form, because a budget has category lines
    fields: [],
    editable: true,
    byStatus: {},
  },
  periods: {
    path: "periods",
    title: "Financial periods",
    one: "period",
    icon: "🗓",
    add: "New period",
    intro: "The months or years the books are divided into.",
    addIntro: "Name the period and say when it starts and ends.",
    fields: [
      { key: "name", label: "Period name", required: true, hint: "For example: October 2026" },
      DATE("starts_on", "Starts on", { required: true }),
      DATE("ends_on", "Ends on", { required: true }),
    ],
    editable: [],
    byStatus: { open: ["close"] },
  },
};

// Grouped for the Finance home page.
export const FINANCE_GROUPS = [
  { title: "Money we owe", kinds: ["bills", "payments", "credits"] },
  { title: "Money coming in", kinds: ["revenue", "cash-receipts"] },
  { title: "Spending and plans", kinds: ["expenses", "budgets"] },
];

// Report pages. `filters` are the simple choices offered on each one.
export const REPORTS = [
  { key: "payables", group: "Operational reports", icon: "🧾", title: "What we owe", text: "Unpaid bills by supplier", filters: [] },
  { key: "expenditure", group: "Operational reports", icon: "🧮", title: "Spending", text: "Money spent, by department", filters: [] },
  { key: "revenue", group: "Operational reports", icon: "📈", title: "Revenue", text: "Money earned", filters: [] },
  { key: "budget-usage", group: "Operational reports", icon: "🎯", title: "Budget use", text: "How much of each budget is used", filters: [] },
  { key: "inventory-valuation", group: "Operational reports", icon: "📦", title: "Stock value", text: "What the stock in the stores is worth", filters: [] },
  { key: "payment-history", group: "Operational reports", icon: "💳", title: "Payment history", text: "Payments made to suppliers", filters: [] },
  { key: "trial-balance", group: "Accounting reports", endpoint: "trial-balance", icon: "⚖", title: "Trial balance", text: "Check that posted debits and credits agree by account", filters: ["dates"] },
  { key: "general-ledger", group: "Accounting reports", endpoint: "general-ledger", icon: "📖", title: "General ledger", text: "Review every posted entry for one account", filters: ["account", "dates"] },
  { key: "department-ledger", group: "Accounting reports", endpoint: "department-ledger", icon: "🏥", title: "Department activity", text: "Trace posted revenue and costs for one department", filters: ["dates"] },
  { key: "profit-loss", group: "Accounting reports", endpoint: "profit-loss", icon: "📊", title: "Profit and loss", text: "Revenue, expenses and net result for a period", filters: ["dates"] },
  { key: "balance-sheet", group: "Accounting reports", endpoint: "balance-sheet", icon: "🏛", title: "Balance sheet", text: "Assets, liabilities and equity on a chosen date", filters: ["as_of"] },
  { key: "cash-flow", group: "Accounting reports", endpoint: "cash-flow", icon: "💧", title: "Cash flow", text: "Cash received and paid, grouped by activity", filters: ["dates"] },
  { key: "aged-receivables", group: "Receivables and tax", endpoint: "receivables/aged", icon: "⏱", title: "Overdue customer balances", text: "See which invoices are current or overdue", filters: ["as_of"] },
  { key: "tax-summary", group: "Receivables and tax", endpoint: "tax-summary", icon: "▤", title: "Tax summary", text: "Review tax totals recorded on posted transactions", filters: ["dates"] },
];
