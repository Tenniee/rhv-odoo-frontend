// frontend/src/app/(erp)/organisation/locations/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import { LOCATION_FIELDS } from "@/config/organisation";
import { useOptions } from "@/lib/useOptions";
import EditableRecord from "@/components/organisation/EditableRecord";
import ActiveSwitch from "@/components/organisation/ActiveSwitch";

export default function LocationPage() {
  const { id } = useParams();
  const depts = useOptions("/departments?limit=100");
  const nameOfDept = (did) => depts.options.find((o) => String(o.id) === String(did))?.label || "";
  // Show the department's name instead of its id.
  const fields = LOCATION_FIELDS.map((f) => (f.key === "owner_department_id" ? { ...f, view: (r) => nameOfDept(r.owner_department_id) } : f));

  return (
    <EditableRecord
      path={`/locations/${id}`}
      fields={fields}
      nameOf={(r) => r.name}
      backHref="/organisation/locations"
      backLabel="All locations"
      facts={(r) => [["Short code", r.code], ["Status", r.is_active === false ? "Switched off" : "In use"]]}
      extra={(record, reload) => <ActiveSwitch path={`/locations/${id}`} active={record.is_active} name={record.name} noun="location" onDone={reload} />}
    />
  );
}