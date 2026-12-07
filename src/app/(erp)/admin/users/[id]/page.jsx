// frontend/src/app/(erp)/admin/users/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import UserDetail from "@/components/admin/UserDetail";

export default function UserPage() {
  const { id } = useParams();
  return <UserDetail id={id} />;
}