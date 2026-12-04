"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { usePagedQuery } from "@/hooks/useApi";
import type { Scheme } from "@/types/domain";

const columns: Column<Scheme>[] = [
  { key: "code", header: "Code", cell: (s) => s.code },
  { key: "name", header: "Scheme", cell: (s) => <span className="font-medium">{s.name}</span> },
  { key: "src", header: "Source", cell: (s) => s.source_river_canal },
  { key: "cap", header: "Installed (kW)", cell: (s) => fmtNum(s.installed_capacity_kw), className: "text-right" },
  { key: "dis", header: "Discharge (L/s)", cell: (s) => fmtNum(s.discharge_capacity_lps), className: "text-right" },
  { key: "area", header: "Command area (ha)", cell: (s) => fmtNum(s.command_area_hectares), className: "text-right" },
  { key: "pumps", header: "Pumps", cell: (s) => s.total_pumps, className: "text-right" },
];

export default function SchemesPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const q = usePagedQuery<Scheme>("/schemes", { page, limit: 20 });
  return (
    <div className="space-y-4">
      <PageHeader title="Schemes" description="Lift irrigation schemes in your jurisdiction" />
      <DataTable columns={columns} rows={q.data?.rows} rowKey={(s) => s.id} loading={q.isLoading} error={q.error?.message} onRetry={() => q.refetch()} onRowClick={(s) => router.push(`/schemes/${s.id}`)} emptyTitle="No schemes found" />
      {q.data && <Pagination meta={q.data.meta} onPageChange={setPage} />}
    </div>
  );
}
