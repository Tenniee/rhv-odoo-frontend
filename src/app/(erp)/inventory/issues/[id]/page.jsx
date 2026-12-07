// frontend/src/app/(erp)/inventory/issues/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import MovementView from "@/components/inventory/MovementView";

export default function IssuePage() {
  const { id } = useParams();
  return <MovementView kind="issue" id={id} />;
}