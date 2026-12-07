// frontend/src/app/(erp)/catalogue/items/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import { PRODUCT_FIELDS } from "@/config/catalogue";
import EditableRecord from "@/components/organisation/EditableRecord";
import ActiveSwitch from "@/components/organisation/ActiveSwitch";
import UnitConversions from "@/components/catalogue/UnitConversions";
import ReorderRules from "@/components/catalogue/ReorderRules";
import SupplierPrices from "@/components/catalogue/SupplierPrices";

export default function ItemPage() {
  const { id } = useParams();
  return (
    <EditableRecord
      path={`/products/${id}`}
      fields={PRODUCT_FIELDS}
      nameOf={(r) => r.name}
      backHref="/catalogue/items"
      backLabel="All items"
      facts={(r) => [["Status", r.is_active === false ? "Switched off. Hidden from searches" : "In use"]]}
      extra={(record, reload) => (
        <>
          <ReorderRules product={record} />
          <UnitConversions product={record} />
          <SupplierPrices product={record} />
          <ActiveSwitch path={`/products/${id}`} active={record.is_active} name={record.name} noun="item" onDone={reload} />
        </>
      )}
    />
  );
}