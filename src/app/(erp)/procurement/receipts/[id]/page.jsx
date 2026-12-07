// frontend/src/app/(erp)/procurement/receipts/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import ReceiptView from "@/components/procurement/ReceiptView";

export default function GoodsReceivedPage() {
  const { id } = useParams();
  return <ReceiptView id={id} />;
}