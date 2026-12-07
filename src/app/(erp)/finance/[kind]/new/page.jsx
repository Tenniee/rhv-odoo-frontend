// frontend/src/app/(erp)/finance/[kind]/new/page.jsx
"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import BillForm from "@/components/finance/BillForm";
import BudgetForm from "@/components/finance/BudgetForm";
import NewRecord from "@/components/organisation/NewRecord";
import { FINANCE_KINDS } from "@/config/finance";

const FORMS = { bill: BillForm, budget: BudgetForm };

export default function NewFinanceRecordPage() {
  const { kind } = useParams();
  const router = useRouter();
  const cfg = FINANCE_KINDS[kind];
  if (!cfg)
    return (
      <main className="page">
        <Link href="/finance" className="back-link">
          <span aria-hidden="true">←</span> Finance
        </Link>
        <div className="card">
          <h1 className="card-title">We could not find that page</h1>
        </div>
      </main>
    );

  // Bills and budgets have item lines, so they use their own forms.
  const Custom = FORMS[cfg.custom];
  if (Custom) {
    const create = async (body) => {
      const res = await apiFetch(`/finance/${cfg.path}`, { method: "POST", body });
      router.push(res?.id ? `/finance/${kind}/${res.id}` : `/finance/${kind}`);
    };
    return (
      <main className="page">
        <Link href={`/finance/${kind}`} className="back-link">
          <span aria-hidden="true">←</span> Back
        </Link>
        <h1 className="page-title">{cfg.add}</h1>
        <section className="card">
          <p className="card-text">{cfg.addIntro}</p>
          <Custom onSubmit={create} onCancel={() => router.push(`/finance/${kind}`)} />
        </section>
      </main>
    );
  }

  return (
    <NewRecord
      key={kind}
      path={`/finance/${cfg.path}`}
      fields={cfg.fields}
      title={cfg.add}
      intro={cfg.addIntro}
      backHref={`/finance/${kind}`}
      detailHref={(id) => `/finance/${kind}/${id}`}
      submitLabel="Save"
    />
  );
}