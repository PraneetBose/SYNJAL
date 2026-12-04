"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { usePagedQuery } from "@/hooks/useApi";
import type { Pump } from "@/types/domain";

const columns: Column<Pump>[] = [
  { key: "n", header: "Pump", cell: (p) => <span className="font-medium">{p.name}</span> },
  { key: "s", header: "Scheme", cell: (p) => p.scheme_id ?? "—" },
  { key: "st", header: "Registered status", cell: (p) => <Badge>{p.status}</Badge> },
  { key: "kw", header: "Rating (kW)", cell: (p) => fmtNum(p.rating_kw), className: "text-right" },
  { key: "fl", header: "Rated flow (L/s)", cell: (p) => fmtNum(p.flow_rate_lps), className: "text-right" },
];

export default function PumpsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const q = usePagedQuery<Pump>("/pumps", { page, limit: 20 });
  return (
    <div className="space-y-4">
      <PageHeader title="Pump Monitoring" description="Registered pumps. Status shown is the stored record, not a live reading. Open a pump for telemetry." />
      <DataTable columns={columns} rows={q.data?.rows} rowKey={(p) => p.id} loading={q.isLoading} error={q.error?.message} onRetry={() => q.refetch()} onRowClick={(p) => router.push(`/pumps/${p.id}`)} emptyTitle="No pumps found" />
      {q.data && <Pagination meta={q.data.meta} onPageChange={setPage} />}
    </div>
  );
}
