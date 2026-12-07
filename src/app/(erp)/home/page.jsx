// frontend/src/app/(erp)/home/page.jsx
"use client";

import { useAuth, displayName } from "@/lib/AuthProvider";
import { useHomeData } from "@/lib/useHomeData";
import { greeting, longToday } from "@/lib/format";
import Notices from "@/components/home/Notices";
import TaskSummary from "@/components/home/TaskSummary";
import Shortcuts from "@/components/home/Shortcuts";
import RecentActivity from "@/components/home/RecentActivity";

export default function HomePage() {
  const { user, permissions } = useAuth();
  const { counts, activity, notifications, errors, loading } = useHomeData();
  const name = displayName(user);

  return (
    <main className="page page-wide">
      <header className="home-hello">
        <h1 className="page-title">
          {greeting()}
          {name ? `, ${name}` : ""}
        </h1>
        <p className="home-date">Today is {longToday()}</p>
      </header>

      <Notices notifications={notifications} />

      {loading && !counts ? (
        <div className="skeleton" aria-hidden="true" />
      ) : (
        <TaskSummary counts={counts} error={errors.counts} loading={loading} />
      )}

      <Shortcuts permissions={permissions} />

      <RecentActivity items={activity} error={errors.activity} loading={loading} />
    </main>
  );
}