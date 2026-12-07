// frontend/src/app/(erp)/inventory/requests/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import RequestView from "@/components/requests/RequestView";

export default function SupplyRequestPage() {
  const { id } = useParams();
  return <RequestView id={id} />;
}