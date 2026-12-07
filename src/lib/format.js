// frontend/src/lib/format.js

// "Good morning" / "Good afternoon" / "Good evening"
export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// "Today, Thursday 22 October" in everyday words
export function longToday(date = new Date()) {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

// "5 minutes ago", "2 hours ago", "Yesterday", or a plain date
export function timeAgo(value) {
  if (!value) return "";
  const then = new Date(value);
  if (Number.isNaN(then.getTime())) return "";

  const minutes = Math.round((Date.now() - then.getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;

  return then.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// 1200 -> "₦1,200.00"
export function money(value) {
  const n = Number(value);
  if (value == null || value === "" || Number.isNaN(n)) return "";
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(n);
}