// frontend/src/app/(erp)/admin/settings/page.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useGet } from "@/lib/useGet";
import ConfirmBox from "@/components/admin/ConfirmBox";
import InfoView from "@/components/admin/InfoView";
import Alert from "@/components/ui/Alert";

// The import approval policy value may arrive as a yes/no, a word, or an object.
function needsApproval(v) {
  if (v == null) return null;
  if (typeof v === "boolean") return v;
  if (typeof v === "object") return needsApproval(v.requires_approval ?? v.required ?? v.value);
  return /require|always|yes|true|approval/i.test(String(v)) && !/not|no_|none|never/i.test(String(v));
}

export default function SettingsPage() {
  const { data, reload } = useGet("/admin/settings");
  const [message, setMessage] = useState("");
  const current = needsApproval(data?.import_approval_policy ?? data?.settings?.import_approval_policy);

  return (
    <main className="page page-wide">
      <Link href="/admin" className="back-link">
        <span aria-hidden="true">←</span> Administration
      </Link>
      <h1 className="page-title">Settings</h1>
      <Alert kind="success">{message}</Alert>

      <section className="card">
        <h2 className="card-title">Uploads from files</h2>
        <p className="card-text">
          Right now:{" "}
          <strong>
            {current == null ? "not known" : current ? "a manager must approve an uploaded file before it is applied" : "uploaded files are applied straight away"}
          </strong>
          .
        </p>
        <ConfirmBox
          button={current ? "Apply uploads straight away" : "Ask a manager to approve uploads"}
          variant="primary"
          explain={
            current
              ? "Uploaded files will be applied as soon as someone confirms them, with no manager approval."
              : "Uploaded files will wait for a manager to approve them before anything is added."
          }
          confirm="Yes, change this setting"
          onConfirm={async () => {
            await apiFetch("/admin/settings/import-approval-policy", { method: "PUT", body: { requires_approval: !current } });
            await reload();
            return "The setting has been changed.";
          }}
          onDone={setMessage}
        />
      </section>

      <h2 className="section-title">All settings</h2>
      <InfoView endpoint="/admin/settings" />
    </main>
  );
}