"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { usePagedQuery } from "@/hooks/useApi";
import type { WaterAudit } from "@/types/domain";

const columns: Column<WaterAudit>[] = [
  { key: "p", header: "Period", cell: (a) => `${a.period_start} → ${a.period_end}` },
  { key: "s", header: "Scheme", cell: (a) => a.scheme_id ?? "—" },
  { key: "w", header: "Pumped (L)", cell: (a) => fmtNum(a.water_pumped_litres), className: "text-right" },
  { key: "d", header: "Delivered (L)", cell: (a) => fmtNum(a.water_delivered_litres), className: "text-right" },
  { key: "l", header: "Loss (%)", cell: (a) => fmtNum(a.loss_percentage), className: "text-right" },
  { key: "e", header: "Energy (kWh)", cell: (a) => fmtNum(a.energy_consumed_kwh), className: "text-right" },
  { key: "i", header: "kWh / 1000 L", cell: (a) => fmtNum(a.energy_intensity_kwh_per_1000l), className: "text-right" },
  { key: "c", header: "Classification", cell: (a) => <Badge>{a.audit_classification}</Badge> },
];

export default function WaterEnergyPage() {
  const [page, setPage] = useState(1);
  const q = usePagedQuery<WaterAudit>("/water-audits", { page, limit: 20 });
  return (
    <div className="space-y-4">
      <PageHeader title="Water-Energy Audit" description="Stored audit records. Values are shown as recorded; the measurement source of each record is not captured in the current data model." />
      <DataTable columns={columns} rows={q.data?.rows} rowKey={(a) => a.id} loading={q.isLoading} error={q.error?.message} onRetry={() => q.refetch()} emptyTitle="No audit records" emptyDescription="No water-energy audits have been stored yet." />
      {q.data && <Pagination meta={q.data.meta} onPageChange={setPage} />}
    </div>
  );
}
