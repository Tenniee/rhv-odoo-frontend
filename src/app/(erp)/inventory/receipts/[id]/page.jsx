// frontend/src/app/(erp)/inventory/receipts/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import MovementView from "@/components/inventory/MovementView";

export default function ReceiptPage() {
  const { id } = useParams();
  return <MovementView kind="receipt" id={id} />;
}