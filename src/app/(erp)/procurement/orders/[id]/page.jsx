// frontend/src/app/(erp)/procurement/orders/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import OrderView from "@/components/procurement/OrderView";

export default function PurchaseOrderPage() {
  const { id } = useParams();
  return <OrderView id={id} />;
}