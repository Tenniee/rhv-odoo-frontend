// frontend/src/app/(erp)/admin/layout.jsx
"use client";

import Link from "next/link";
import { isAdmin } from "@/lib/admin";
import { useAuth } from "@/lib/AuthProvider";

// Administration is only for administrators. The server also checks, this
// just keeps everyone else from seeing screens they cannot use.
export default function AdminLayout({ children }) {
  const { roles, permissions } = useAuth();
  if (!isAdmin(roles, permissions)) {
    return (
      <main className="page">
        <div className="card">
          <h1 className="card-title">This area is for administrators</h1>
          <p className="card-text">You do not have access to this part of the system. If you think you should, please ask an administrator.</p>
          <Link href="/home" className="btn btn-primary">
            Go to Home
          </Link>
        </div>
      </main>
    );
  }
  return children;
}