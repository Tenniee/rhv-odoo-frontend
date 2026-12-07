// frontend/src/app/(erp)/uploads/[id]/page.jsx
"use client";

import { useParams } from "next/navigation";
import BatchView from "@/components/imports/BatchView";

export default function UploadBatchPage() {
  const { id } = useParams();
  return <BatchView id={id} />;
}