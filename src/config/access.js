// frontend/src/config/access.js

// Which permission opens which part of the app. The FIRST rule that matches a page is used.
// `any` means "at least one of these". People with no matching permission do not see the
// menu item, the home tile or the page. The server still checks every action either way.
// Areas with no rule here (home, my tasks, notifications, search, account) are open to everyone.
export const ROUTE_RULES = [
  // Writing screens first (more specific)
  { match: /^\/finance\/[^/]+\/new/, any: ["finance.manage"] },
  { match: /^\/hr\/(entitlements|adjustments)\/new/, any: ["hr.manage"] },
  { match: /^\/procurement\/(orders|receipts)\/new/, any: ["procurement.manage"] },
  { match: /^\/procurement\/requests\/[^/]+\/quotes/, any: ["procurement.manage"] },

  // Whole areas
  { match: /^\/finance(\/|$)/, any: ["finance.read", "finance.manage"] },
  { match: /^\/hr\/leave(\/|$)/, any: ["hr.read", "hr.manage"] }, // own leave is filtered by the server
  { match: /^\/hr(\/|$)/, any: ["hr.read", "hr.manage"] },
  { match: /^\/procurement(\/|$)/, any: ["procurement.read", "procurement.manage"] },
  { match: /^\/inventory\/requests(\/|$)/, any: ["stock_requests.read", "stock_requests.create", "stock_requests.approve"] },
  { match: /^\/inventory(\/|$)/, any: ["inventory.read"] },

  // Administration
  { match: /^\/admin\/users(\/|$)/, any: ["users.read", "users.create", "users.update"] },
  { match: /^\/admin\/roles(\/|$)/, any: ["roles.read", "roles.manage"] },
  { match: /^\/admin\/delegations(\/|$)/, any: ["delegations.manage"] },
  { match: /^\/admin\/workflows(\/|$)/, any: ["workflows.manage", "workflows.read"] },
  { match: /^\/admin(\/|$)/, any: ["users.read", "roles.read", "workflows.manage", "delegations.manage"] },
];