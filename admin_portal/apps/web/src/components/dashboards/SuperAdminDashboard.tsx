"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fmtNum } from "@/components/ui/format";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { ErrorState } from "@/components/ui/states";
import { useItemQuery } from "@/hooks/useApi";
import type { DistrictRollup, DistrictsDashboard } from "@/types/domain";
import { NotAvailableCard } from "./shared";

const DistrictBarChart = dynamic(() => import("./DistrictBarChart"), { ssr: false, loading: () => <Skeleton className="h-72 w-full" /> });

const columns: Column<DistrictRollup>[] = [
  { key: "n", header: "District", cell: (d) => <span className="font-medium">{d.name}</span> },
  { key: "s", header: "Schemes", cell: (d) => fmtNum(d.schemes), className: "text-right" },
  { key: "p", header: "Pumps", cell: (d) => fmtNum(d.pumps), className: "text-right" },
  { key: "f", header: "Farmers", cell: (d) => fmtNum(d.farmers), className: "text-right" },
  { key: "r", header: "Requests", cell: (d) => fmtNum(d.requests), className: "text-right" },
  { key: "o", header: "Open", cell: (d) => fmtNum(d.openRequests), className: "text-right" },
  { key: "e1", header: "L1", cell: (d) => fmtNum(d.escalatedL1), className: "text-right" },
  { key: "e2", header: "L2", cell: (d) => fmtNum(d.escalatedL2), className: "text-right" },
];

const links = [
  ["/escalations", "Escalation monitoring"], ["/authorities", "Authority accounts"], ["/audit-logs", "Audit log"], ["/reports", "Reports"],
] as const;

export function SuperAdminDashboard() {
  const q = useItemQuery<DistrictsDashboard>("/dashboard/districts");
  const t = q.data?.totals;
  if (q.error) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  return (
    <div className="space-y-6">
      <section aria-label="State summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Districts" value={fmtNum(t?.districts)} loading={q.isLoading} />
        <StatCard label="Schemes" value={fmtNum(t?.schemes)} loading={q.isLoading} />
        <StatCard label="Farmers" value={fmtNum(t?.farmers)} loading={q.isLoading} />
        <StatCard label="Pumps" value={fmtNum(t?.pumps)} loading={q.isLoading} />
        <StatCard label="Requests & tickets" value={fmtNum(t?.requests)} loading={q.isLoading} />
        <StatCard label="Open" value={fmtNum(t?.openRequests)} hint="Submitted or under review" loading={q.isLoading} />
        <StatCard label="Escalated L1" value={fmtNum(t?.escalatedL1)} hint="Past the Level 1 SLA" loading={q.isLoading} />
        <StatCard label="Escalated L2" value={fmtNum(t?.escalatedL2)} hint="Past the Level 2 SLA" loading={q.isLoading} />
      </section>
      <section aria-label="District performance" className="space-y-3">
        <h2 className="text-sm font-semibold text-ink">District-wise open and escalated requests</h2>
        {q.data && q.data.districts.length > 0 && <div className="rounded-xl border border-line bg-white p-4"><DistrictBarChart rows={q.data.districts} /></div>}
        <DataTable columns={columns} rows={q.data?.districts} rowKey={(d) => d.districtId} loading={q.isLoading} emptyTitle="No districts" />
      </section>
      <section aria-label="Administration" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {links.map(([href, label]) => <Link key={href} href={href} className="rounded-xl border border-line bg-white p-4 text-sm font-medium text-forest hover:bg-mint">{label} →</Link>)}
      </section>
      <section aria-label="Not yet available" className="grid gap-3 md:grid-cols-2">
        <NotAvailableCard title="Water and energy consumption overview" reason="Needs a state-wide aggregate of stored audits; see Reports for the per-scheme figures that exist." />
        <NotAvailableCard title="Permission management" reason="Permissions are fixed per role in code for now; per-user overrides need an approved database change." />
      </section>
    </div>
  );
}
