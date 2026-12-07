// frontend/src/app/page.jsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthProvider";

// The front door: send people to Home if signed in, otherwise to Sign in.
export default function RootPage() {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "signed-in") router.replace("/home");
    if (status === "signed-out") router.replace("/login");
  }, [status, router]);

  return (
    <div className="center-screen" role="status" aria-live="polite">
      <div>
        <div className="big-spinner" />
        <p className="card-text" style={{ marginTop: "1rem" }}>Loading…</p>
      </div>
    </div>
  );
}