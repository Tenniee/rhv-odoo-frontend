// frontend/src/app/(erp)/admin/users/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { userOf } from "@/lib/admin";

export default function UsersPage() {
  return (
    <EntityList
      title="Users"
      intro="Everyone who can sign in. Tap a person to manage their account."
      endpoint="/users"
      backHref="/admin"
      addHref="/admin/users/new"
      addLabel="Add a user"
      searchPlaceholder="Type a name or sign-in name"
      emptyTitle="No users yet"
      emptyText="Press “Add a user” to create the first account."
      toRow={(raw) => {
        const u = userOf(raw);
        return {
          key: u.id,
          href: `/admin/users/${u.id}`,
          icon: u.active ? "👤" : "🚫",
          title: u.name,
          subtitle: [u.username, u.email, u.active ? "" : "Switched off"].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}