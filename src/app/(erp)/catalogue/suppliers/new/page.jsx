// frontend/src/app/(erp)/catalogue/suppliers/new/page.jsx
"use client";

import NewRecord from "@/components/organisation/NewRecord";
import { SUPPLIER_FIELDS } from "@/config/catalogue";
import { codeFromName } from "@/lib/admin";

export default function NewSupplierPage() {
  return (
    <NewRecord
      path="/suppliers"
      fields={SUPPLIER_FIELDS}
      title="Add a supplier"
      intro="Only the name is needed. You can add the rest later."
      backHref="/catalogue/suppliers"
      detailHref={(id) => `/catalogue/suppliers/${id}`}
      submitLabel="Save supplier"
      transform={(p) => ({ ...p, code: codeFromName(p.name).toUpperCase().slice(0, 40) })}
    />
  );
}