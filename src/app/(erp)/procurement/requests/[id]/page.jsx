// frontend/src/app/(erp)/procurement/requests/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import PurchaseRequestView from "@/components/procurement/PurchaseRequestView";

export default function PurchaseRequestPage() {
  const { id } = useParams();
  return <PurchaseRequestView id={id} />;
}