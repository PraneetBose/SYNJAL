"use client";

import Link from "next/link";
import { fmtNum } from "@/components/ui/format";
import { StatCard } from "@/components/ui/StatCard";
import { ErrorState } from "@/components/ui/states";
import { useItemQuery } from "@/hooks/useApi";
import { can } from "@/lib/permissions";
import { useAuth } from "@/providers/AuthProvider";
import type { DashboardSummary } from "@/types/domain";
import { NotAvailableCard } from "./shared";

/** Why a role's dedicated widgets are not built yet. Shown instead of invented numbers. */
const PENDING: Record<string, { title: string; reason: string }> = {
  district_magistrate: { title: "Officer activity and performance analytics", reason: "Dedicated district analytics are planned for the next phase." },
  officer: { title: "Assigned tasks and inspections", reason: "Requests cannot be assigned to an individual officer yet; you see all requests in your district." },
  municipality: { title: "Maintenance tracking", reason: "There is no maintenance data model yet. Municipality access is district-wide for now." },
  electricity_officer: { title: "Pump-wise energy usage and anomalies", reason: "Dedicated energy analytics are planned for the next phase; no anomaly rule has been defined." },
  contractor: { title: "Work orders and repair progress", reason: "Work-order, fault and scheme-assignment data do not exist yet, so this role has no data access." },
  operator: { title: "Assigned pumps, running hours and faults", reason: "Scheme assignments and fault records do not exist yet, so this role has no data access." },
};

/** Interim dashboard for every non-Super-Admin role: real, district-scoped counts the role is allowed to read. */
export function DistrictDashboard({ role }: { role: string }) {
  const { profile } = useAuth();
  const allowed = can(profile, "dashboard:read");
  const summary = useItemQuery<DashboardSummary>("/dashboard/summary", allowed);
  const s = summary.data;
  const pending = PENDING[role];
  return (
    <div className="space-y-6">
      {!allowed ? <NotAvailableCard title="No dashboard data for this role yet" reason={pending?.reason ?? "This role has no dashboard permissions."} />
        : summary.error ? <ErrorState message={summary.error.message} onRetry={() => summary.refetch()} />
        : (
          <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Farmers" value={fmtNum(s?.farmers)} loading={summary.isLoading} />
            <StatCard label="Schemes" value={fmtNum(s?.schemes)} loading={summary.isLoading} />
            <StatCard label="Pumps" value={fmtNum(s?.pumps)} loading={summary.isLoading} />
            <StatCard label="Requests & tickets" value={fmtNum(s?.requests)} loading={summary.isLoading} />
            <StatCard label="Awaiting review" value={fmtNum(s?.requestsAwaitingReview)} hint="No decision recorded yet" loading={summary.isLoading} />
          </section>
        )}
      {can(profile, "escalations:read") && <Link href="/escalations" className="inline-block rounded-xl border border-line bg-white px-4 py-3 text-sm font-medium text-forest hover:bg-mint">Escalations →</Link>}
      {pending && allowed && <NotAvailableCard title={pending.title} reason={pending.reason} />}
    </div>
  );
}
