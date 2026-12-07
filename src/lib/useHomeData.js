// frontend/src/lib/useHomeData.js
"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

// Loads everything the Home page needs. Each request is independent,
// so if one fails the others still show and only that box shows a message.
export function useHomeData() {
  const [summary, setSummary] = useState(null); // {pending_tasks, unread_notifications}
  const [counts, setCounts] = useState(null); // {pending, overdue, completed}
  const [activity, setActivity] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [s, c, a, n] = await Promise.allSettled([
      apiFetch("/dashboard"),
      apiFetch("/tasks/my/counts"),
      apiFetch("/dashboard/recent-activity"),
      apiFetch("/notifications"),
    ]);

    const nextErrors = {};
    if (s.status === "fulfilled") setSummary(s.value);
    else nextErrors.summary = s.reason?.message;

    if (c.status === "fulfilled") setCounts(c.value);
    else nextErrors.counts = c.reason?.message;

    if (a.status === "fulfilled") setActivity(a.value?.items ?? []);
    else nextErrors.activity = a.reason?.message;

    if (n.status === "fulfilled") setNotifications(n.value?.notifications ?? []);
    else nextErrors.notifications = n.reason?.message;

    setErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { summary, counts, activity, notifications, errors, loading, reload: load };
}