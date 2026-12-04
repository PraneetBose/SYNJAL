"use client";

import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fmtDate } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { usePagedQuery } from "@/hooks/useApi";
import type { AuditLog } from "@/types/domain";

const columns: Column<AuditLog>[] = [
  { key: "t", header: "Time", cell: (l) => fmtDate(l.timestamp) },
  { key: "a", header: "Actor", cell: (l) => `${l.actor_name} (${l.actor_role})` },
  { key: "x", header: "Action", cell: (l) => <span className="font-medium">{l.action}</span> },
  { key: "e", header: "Target", cell: (l) => `${l.target_entity} · ${l.target_id}` },
  { key: "d", header: "Details", cell: (l) => (l.details ? <details><summary className="cursor-pointer text-brand">View</summary><pre className="mt-1 max-w-sm overflow-x-auto whitespace-pre-wrap text-xs">{JSON.stringify(l.details, null, 2)}</pre></details> : "—") },
];

// Read-only by design: there are no edit or delete actions for audit records.
export default function AuditLogsPage() {
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const q = usePagedQuery<AuditLog>("/audit-logs", { action, page, limit: 25 });
  return (
    <div className="space-y-4">
      <PageHeader title="Audit Logs" description="Append-only record of administrative activity." />
      <div className="max-w-sm">
        <SearchInput label="Filter by exact action" placeholder="Action, e.g. VIEWED_FARMER_PROFILE" value={action} onChange={(v) => { setAction(v.trim()); setPage(1); }} />
      </div>
      <DataTable columns={columns} rows={q.data?.rows} rowKey={(l) => l.id} loading={q.isLoading} error={q.error?.message} onRetry={() => q.refetch()} emptyTitle="No audit events" />
      {q.data && <Pagination meta={q.data.meta} onPageChange={setPage} />}
    </div>
  );
}
