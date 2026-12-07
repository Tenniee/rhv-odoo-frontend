// frontend/src/app/(erp)/hr/leave/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import LeaveView from "@/components/hr/LeaveView";

export default function LeaveRequestPage() {
  const { id } = useParams();
  return <LeaveView id={id} />;
}