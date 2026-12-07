// frontend/src/components/common/Can.jsx
"use client";

import { useAccess } from "@/lib/access";

// Show the children only to people who have the permission.
//   <Can code="finance.manage">…button…</Can>
//   <Can code="stock_requests.approve" department={request.departmentId}>…</Can>
//   <Can any={["hr.read", "hr.manage"]}>…</Can>
export default function Can({ code, any, department, location, children, fallback = null }) {
  const { can, canAny } = useAccess();
  const scope = { departmentId: department, locationId: location };
  const ok = code ? can(code, scope) : any ? canAny(any, scope) : true;
  return ok ? children : fallback;
}