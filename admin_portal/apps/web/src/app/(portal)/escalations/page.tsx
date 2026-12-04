"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fmtDate } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { usePagedQuery } from "@/hooks/useApi";
import type { EscalatedRequest } from "@/types/domain";

const columns: Column<EscalatedRequest>[] = [
  { key: "id", header: "Request", cell: (r) => <Link className="text-brand underline" href={`/irrigation-requests/${encodeURIComponent(r.id)}`}>{r.id}</Link> },
  { key: "f", header: "Farmer", cell: (r) => r.farmer_name },
  { key: "l", header: "Level", cell: (r) => <Badge tone={r.escalation_level >= 2 ? "danger" : "warning"}>{`L${r.escalation_level}`}</Badge> },
  { key: "to", header: "Escalated to", cell: (r) => (r.escalated_to_role ?? "—").replace(/[_+]/g, (c) => (c === "+" ? " + " : " ")) },
  { key: "s", header: "Status", cell: (r) => <Badge>{r.status}</Badge> },
  { key: "sub", header: "Submitted", cell: (r) => fmtDate(r.submitted_at) },
  { key: "esc", header: "Escalated", cell: (r) => fmtDate(r.escalated_at) },
];

export default function EscalationsPage() {
  const [page, setPage] = useState(1);
  const q = usePagedQuery<EscalatedRequest>("/escalations", { page, limit: 25 });
  return (
    <div className="space-y-4">
      <PageHeader title="Escalations" description="Requests with no decision past the SLA: Level 1 goes to the District Magistrate, Level 2 also to the Super Admin." />
      <DataTable columns={columns} rows={q.data?.rows} rowKey={(r) => r.id} loading={q.isLoading} error={q.error?.message} onRetry={() => q.refetch()} emptyTitle="No escalated requests" />
      {q.data && <Pagination meta={q.data.meta} onPageChange={setPage} />}
    </div>
  );
}
