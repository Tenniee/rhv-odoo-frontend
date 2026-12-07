// frontend/src/app/(erp)/finance/[kind]/page.jsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import EntityList from "@/components/organisation/EntityList";
import { FINANCE_KINDS } from "@/config/finance";
import { financeOf, financeStatus } from "@/lib/finance";
import { money } from "@/lib/format";

export default function FinanceListPage() {
  const { kind } = useParams();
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

  return (
    <EntityList
      key={kind}
      title={cfg.title}
      intro={cfg.intro}
      endpoint={`/finance/${cfg.path}`}
      backHref="/finance"
      addHref={`/finance/${kind}/new`}
      addLabel={cfg.add}
      searchPlaceholder="Type a number or name"
      emptyTitle={`No ${cfg.title.toLowerCase()} yet`}
      emptyText={`Press “${cfg.add}” to add the first one.`}
      toRow={(raw) => {
        const f = financeOf(raw, kind);
        const st = financeStatus(kind, f.status);
        const title = f.number && !/^\w[\w ]* \d+$/.test(f.number) ? f.number : f.description || f.number;
        return {
          key: f.id,
          href: `/finance/${kind}/${f.id}`,
          icon: cfg.icon,
          title,
          subtitle: [f.supplier || f.department, st.label, f.amount != null ? money(f.amount) : ""].filter(Boolean).join(" · "),
        };
      }}
    />
  );
}