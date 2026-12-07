// frontend/src/app/(erp)/hr/adjustments/new/page.jsx
import { Suspense } from "react";
import AdjustForm from "@/components/hr/AdjustForm";

export const metadata = { title: "Correct leave days" };
export default function Page() {
  return (
    <Suspense fallback={null}>
      <AdjustForm />
    </Suspense>
  );
}