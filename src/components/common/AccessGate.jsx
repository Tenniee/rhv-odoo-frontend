// frontend/src/components/common/AccessGate.jsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccess } from "@/lib/access";

// Wrap the page area once (in the signed-in layout). If the person has no permission for the page
// they typed or bookmarked, they see a friendly message instead of a screen full of errors.
export default function AccessGate({ children }) {
  const { ready, canOpen } = useAccess();
  const path = usePathname();

  if (!ready) return <main className="page"><div className="skeleton" aria-hidden="true" /></main>;
  if (canOpen(path)) return children;

  return (
    <main className="page">
      <section className="card">
        <h1 className="page-title">This part is not for your role</h1>
        <p className="card-text">You do not have access to this page. If you think you should, please ask the person who looks after user accounts.</p>
        <Link href="/home" className="btn btn-primary">
          Go to Home
        </Link>
      </section>
    </main>
  );
}