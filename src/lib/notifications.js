// frontend/src/lib/notifications.js
import { apiFetch } from "@/lib/api";

// The list endpoint returns { notifications: [...] }.
export function notificationsOf(data) {
  const rows = data?.notifications ?? data?.items ?? (Array.isArray(data) ? data : []);
  return rows.map((n) => ({
    id: n.id,
    message: n.message || "You have a new message.",
    url: n.action_url || "",
    entityType: n.entity_type,
    createdAt: n.created_at,
    unread: !n.read_at,
  }));
}

// Open the record a notification is about. Only paths inside this app are followed.
export function safeUrl(url) {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "";
}

export async function markRead(id) {
  try {
    await apiFetch(`/notifications/${id}/read`, { method: "POST" });
  } catch {
    /* Not being able to mark it read must never stop the person opening the record. */
  }
}

export function markAllRead() {
  return apiFetch("/notifications/read-all", { method: "POST" });
}