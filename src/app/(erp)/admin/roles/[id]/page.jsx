// frontend/src/app/(erp)/admin/roles/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import { roleOf } from "@/lib/admin";
import EditableRecord from "@/components/organisation/EditableRecord";
import PermissionEditor from "@/components/admin/PermissionEditor";

const FIELDS = [
  { key: "name", label: "Role name", required: true },
  { key: "description", label: "What is this role for?", type: "textarea" },
];

export default function RolePage() {
  const { id } = useParams();
  return (
    <EditableRecord
      path={`/roles/${id}`}
      fields={FIELDS}
      nameOf={(r) => roleOf(r).name}
      backHref="/admin/roles"
      backLabel="All roles"
      extra={(record, reload) => {
        const r = roleOf(record);
        return <PermissionEditor key={r.permissionIds.join()} roleId={id} roleName={r.name} current={r.permissionIds} onSaved={reload} />;
      }}
    />
  );
}