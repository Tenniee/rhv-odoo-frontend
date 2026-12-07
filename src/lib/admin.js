// frontend/src/lib/admin.js
import { fullName, itemsOf } from "@/lib/org";
import { humanize, shortDate } from "@/lib/tasks";

// Field names are best guesses until we see real API responses. If a value
// shows up empty on screen, add the real field name to the matching line.

// Who counts as an administrator: a role with "admin" in its name, or any
// permission that mentions administration. The server still has the final say.
export function isAdmin(roles = [], permissions = []) {
  return (
    roles.some((r) => /admin/i.test(typeof r === "string" ? r : r?.name || r?.code || "")) ||
    permissions.some((p) => /^(admin|users|roles)\b|admin/i.test(String(p)))
  );
}

export function userOf(raw = {}) {
  const u = raw?.user ?? raw ?? {};
  const active = u.is_active ?? u.active ?? (u.status ? String(u.status).toLowerCase() === "active" : true);
  return {
    id: u.id ?? u.user_id,
    username: u.username,
    name: fullName(u) || u.username || "",
    fullName: u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" "),
    email: u.email,
    department: u.department_name,
    employeeId: u.employee_id,
    active: active !== false,
    // Current role assignments. `role_id` is the role; `id` would be the assignment.
    roles: (raw?.roles ?? u.roles ?? []).map((r) =>
      typeof r === "string"
        ? { id: r, name: r }
        : {
            id: r.role_id ?? r.id,
            name: r.name || r.role_name || r.code || "Role",
            departmentId: r.department_id ?? null,
            locationId: r.location_id ?? null,
            validTo: r.valid_to ?? null,
          }
    ),
    createdAt: u.created_at,
  };
}

export function roleOf(raw = {}) {
  const r = raw?.role ?? raw ?? {};
  return {
    id: r.id ?? r.role_id,
    name: r.name || r.code || "",
    description: r.description,
    active: r.is_active !== false,
    // The ids of the permissions this role has (needs GET /roles/{id}).
    permissionIds: (r.permission_ids ?? (r.permissions ?? []).map((p) => (typeof p === "object" ? p.id : null))).filter((x) => x != null).map(String),
  };
}

// The permission catalogue, grouped by the part before the first dot or colon.
export function permissionGroups(raw) {
  const list = itemsOf(raw?.permissions ?? raw ?? []).map((p) =>
    typeof p === "string" ? { id: p, code: p, text: "" } : { id: p.id ?? p.code, code: p.code || p.name || p.key, text: p.description || p.label || "" }
  );
  const groups = {};
  for (const p of list.filter((x) => x.code)) {
    const g = String(p.code).split(/[.:]/)[0];
    (groups[g] ||= []).push(p);
  }
  return Object.entries(groups).map(([k, items]) => ({ key: k, title: humanize(k), items }));
}

export const sessionOf = (s = {}) => ({
  id: s.id ?? s.session_id,
  startedAt: s.created_at,
  expiresAt: s.expires_at,
  endedAt: s.revoked_at,
  active: s.active === true,
});

export const delegationOf = (d = {}) => {
  const end = d.valid_to ? new Date(d.valid_to) : null;
  return {
    id: d.id,
    fromId: d.delegator_user_id,
    toId: d.delegate_user_id,
    permissionId: d.permission_id,
    start: d.valid_from,
    end: d.valid_to,
    reason: d.reason,
    allProducts: d.all_products !== false,
    products: Array.isArray(d.products) ? d.products : [],
    active: !end || end > new Date(),
  };
};

export const when = (d) => (d ? shortDate(d) : "");

// ---- Workflows -------------------------------------------------------

// "Purchase request approval" -> "purchase_request_approval".
// People type the name; the system makes the code.
export function codeFromName(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function workflowOf(raw = {}) {
  const w = raw?.workflow ?? raw ?? {};
  return {
    id: w.id,
    code: w.code,
    name: w.name || humanize(w.code || ""),
    active: w.is_active !== false,
    liveVersion: w.version_no ?? null,
    liveStatus: w.latest_version_status || "",
  };
}

export function versionOf(v = {}) {
  return { id: v.id, number: v.version_no, status: String(v.status || "").toLowerCase(), publishedAt: v.published_at };
}

export const VERSION_STATUS = {
  draft: { label: "Draft", tone: "red", text: "Being edited. Nobody follows it yet." },
  published: { label: "Live", tone: "blue", text: "This is the version everyone follows now." },
  retired: { label: "Retired", tone: "plain", text: "Replaced by a newer version." },
};

let counter = 0;
export const newUid = () => `s${Date.now().toString(36)}${counter++}`;

// A step as the editor holds it. `uid` is only for the screen.
export function stepFromApi(s = {}) {
  return {
    uid: s.id || newUid(),
    title: s.config?.title || humanize(s.step_key || "Step"),
    key: s.step_key || "",
    kind: s.approver_role_id != null || s.required_permission_id == null ? "role" : "permission",
    roleId: s.approver_role_id != null ? String(s.approver_role_id) : "",
    permissionId: s.required_permission_id != null ? String(s.required_permission_id) : "",
    note: s.config?.note || "",
    order: s.step_order ?? 0,
  };
}

const asId = (v) => (v === "" || v == null ? null : /^\d+$/.test(v) ? Number(v) : v);

// Steps in screen order -> the body the API wants. The step key is made
// from the title and kept unique; the order is simply 1, 2, 3...
export function stepsToApi(steps) {
  const used = new Set();
  return steps.map((s, i) => {
    let base = codeFromName(s.title) || `step_${i + 1}`;
    let key = base;
    for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
    used.add(key);
    const byRole = s.kind === "role";
    return {
      step_key: key,
      step_order: i + 1,
      approver_role_id: byRole ? asId(s.roleId) : null,
      required_permission_id: byRole ? null : asId(s.permissionId),
      config: { title: s.title.trim(), ...(s.note.trim() ? { note: s.note.trim() } : {}) },
    };
  });
}

// What is wrong with the steps, in plain words (empty = fine).
export function stepProblems(steps) {
  const out = [];
  if (!steps.length) out.push("Add at least one step.");
  steps.forEach((s, i) => {
    if (!s.title.trim()) out.push(`Step ${i + 1} needs a name.`);
    if (s.kind === "role" ? !s.roleId : !s.permissionId) out.push(`Step ${i + 1} needs someone to approve it.`);
  });
  return out;
}
