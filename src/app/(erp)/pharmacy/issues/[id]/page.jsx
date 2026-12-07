// frontend/src/app/(erp)/pharmacy/issues/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import IssueView from "@/components/pharmacy/IssueView";

export default function IssuePage() {
  const { id } = useParams();
  return <IssueView id={id} />;
}