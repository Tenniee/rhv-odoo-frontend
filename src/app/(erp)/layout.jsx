// frontend/src/app/(erp)/layout.jsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthProvider";
import TopBar from "@/components/layout/Topbar"
import BottomNav from "@/components/layout/BottomNav";

// Every page inside (erp) needs a signed-in person.
export default function ErpLayout({ children }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "signed-out") router.replace("/login");
  }, [status, router]);

  if (status !== "signed-in") {
    return (
      <div className="center-screen" role="status" aria-live="polite">
        <div>
          <div className="big-spinner" />
          <p className="card-text" style={{ marginTop: "1rem" }}>Loading…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <TopBar />
      {children}
      <BottomNav />
    </>
  );
}