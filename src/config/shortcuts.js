// frontend/src/config/shortcuts.js
import { isAdmin } from "@/lib/admin";

// Big buttons on the Home page. Keep this list short (4 to 6) so the
// page never feels crowded.
//
// `permission`: leave null to show to everyone. To limit a shortcut, put the
// exact permission string from GET /auth/permissions here and it will only
// show to people who have it.
//
// `href`: pages are created as we build the later sections, so a link may not
// open anything until that page exists.
export const SHORTCUTS = [
  {
    key: "tasks",
    icon: "✔",
    title: "My tasks",
    text: "See what is waiting for you",
    href: "/tasks",
    permission: null,
  },
  {
    key: "supplies",
    icon: "📦",
    title: "Request supplies",
    text: "Ask the Store for what you need",
    href: "/inventory/requests",
    permission: null,
  },
  {
    key: "inventory",
    icon: "🏬",
    title: "Store and stock",
    text: "Check stock, receive goods, issue items",
    href: "/inventory",
    permission: null,
  },
  {
    key: "procurement",
    icon: "🛒",
    title: "Purchasing",
    text: "Purchase requests, orders and deliveries",
    href: "/procurement",
    permission: null,
  },
  {
    key: "finance",
    icon: "💰",
    title: "Finance",
    text: "Bills, payments, revenue, budgets and reports",
    href: "/finance",
    permission: null,
  },
  {
    key: "pharmacy",
    icon: "💊",
    title: "Pharmacy",
    text: "Dispense medicine, returns, stock and reports",
    href: "/pharmacy",
    permission: null,
  },
  {
    key: "hr",
    icon: "🌴",
    title: "Staff and leave",
    text: "Employees, leave requests and leave days",
    href: "/hr",
    permission: null,
  },
  {
    key: "uploads",
    icon: "📤",
    title: "Upload from a file",
    text: "Add many records at once, then check them",
    href: "/uploads",
    permission: null,
  },
  {
    key: "analytics",
    icon: "📊",
    title: "Reports",
    text: "See how the hospital is doing",
    href: "/analytics",
    permission: null,
  },
  {
    key: "admin",
    icon: "🛠",
    title: "Administration",
    text: "Users, roles, settings and system checks",
    href: "/admin",
    permission: null,
    adminOnly: true,
  },
  {
    key: "search",
    icon: "🔍",
    title: "Find a record",
    text: "Search by name, number or item",
    href: "/search",
    permission: null,
  },
  {
    key: "organisation",
    icon: "👥",
    title: "Staff and departments",
    text: "Departments, locations and employees",
    href: "/organisation",
    permission: null,
  },
  {
    key: "catalogue",
    icon: "🧴",
    title: "Items and suppliers",
    text: "Items, suppliers, categories and units",
    href: "/catalogue",
    permission: null,
  },
  {
    key: "account",
    icon: "👤",
    title: "My account",
    text: "Change your password or sign out",
    href: "/account",
    permission: null,
  },
];

export function canSee(shortcut, permissions, roles = []) {
  if (shortcut.adminOnly) return isAdmin(roles, permissions);
  if (!shortcut.permission) return true;
  return (permissions || []).includes(shortcut.permission);
}