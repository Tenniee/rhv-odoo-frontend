// frontend/src/app/(erp)/catalogue/suppliers/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import { SUPPLIER_FIELDS } from "@/config/catalogue";
import EditableRecord from "@/components/organisation/EditableRecord";
import ActiveSwitch from "@/components/organisation/ActiveSwitch";

export default function SupplierPage() {
  const { id } = useParams();
  return (
    <EditableRecord
      path={`/suppliers/${id}`}
      fields={SUPPLIER_FIELDS}
      nameOf={(r) => r.name}
      backHref="/catalogue/suppliers"
      backLabel="All suppliers"
      facts={(r) => [["Supplier code", r.code], ["Status", r.is_active === false ? "Switched off" : "In use"]]}
      extra={(record, reload) => <ActiveSwitch path={`/suppliers/${id}`} active={record.is_active} name={record.name} noun="supplier" onDone={reload} />}
    />
  );
}