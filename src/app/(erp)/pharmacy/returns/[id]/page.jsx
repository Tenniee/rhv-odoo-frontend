// frontend/src/app/(erp)/pharmacy/returns/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import ReturnView from "@/components/pharmacy/ReturnView";

export default function ReturnPage() {
  const { id } = useParams();
  return <ReturnView id={id} />;
}