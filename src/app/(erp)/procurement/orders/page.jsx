// frontend/src/app/(erp)/procurement/orders/page.jsx
"use client";

import EntityList from "@/components/organisation/EntityList";
import { orderOf, orderStatus } from "@/lib/procurement";
import { money } from "@/lib/format";

export default function PurchaseOrdersPage() {
  return (
    <EntityList
      title="Purchase orders"
      intro="Orders placed with suppliers. Tap one to see it or to record a delivery."
      endpoint="/procurement/purchase-orders"
      backHref="/procurement"
      addHref="/procurement/orders/new"
      addLabel="New purchase order"
      searchPlaceholder="Type an order number or supplier"
      emptyTitle="No purchase orders yet"
      emptyText="Orders are usually made from an approved purchase request."
      toRow={(raw) => {
        const o = orderOf(raw);
        const status = orderStatus(o.status, o.stillDue);
        return {
          key: o.id,
          href: `/procurement/orders/${o.id}`,
          icon: "🧾",
          title: o.number,
          subtitle: [o.supplier, status.label, o.total != null ? money(o.total) : ""].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}