"use client";

import { useParams } from "next/navigation";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DetailList } from "@/components/ui/DetailList";
import { fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorState } from "@/components/ui/states";
import { Skeleton } from "@/components/ui/Skeleton";
import { useItemQuery } from "@/hooks/useApi";
import type { Pump, Scheme } from "@/types/domain";

const pumpCols: Column<Pump>[] = [
  { key: "n", header: "Pump", cell: (p) => <span className="font-medium">{p.name}</span> },
  { key: "kw", header: "Rating (kW)", cell: (p) => fmtNum(p.rating_kw), className: "text-right" },
  { key: "fl", header: "Flow (L/s)", cell: (p) => fmtNum(p.flow_rate_lps), className: "text-right" },
  { key: "hd", header: "Head (m)", cell: (p) => fmtNum(p.head_meters), className: "text-right" },
  { key: "st", header: "Status", cell: (p) => <Badge>{p.status}</Badge> },
];

export default function SchemeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const q = useItemQuery<Scheme & { pumps: Pump[] }>(`/schemes/${encodeURIComponent(id)}`);
  if (q.error) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-40 w-full" />;
  const s = q.data;
  return (
    <div className="space-y-6">
      <PageHeader title={s.name} description={`Scheme ${s.code}`} />
      <div className="rounded-xl border border-line bg-white p-5">
        <DetailList items={[["Source", s.source_river_canal], ["Installed capacity", `${fmtNum(s.installed_capacity_kw)} kW`], ["Discharge capacity", `${fmtNum(s.discharge_capacity_lps)} L/s`], ["Command area", `${fmtNum(s.command_area_hectares)} ha`], ["Pumps (registered)", s.total_pumps]]} />
      </div>
      <h2 className="text-sm font-semibold text-navy">Pumps</h2>
      <DataTable columns={pumpCols} rows={s.pumps} rowKey={(p) => p.id} emptyTitle="No pumps registered for this scheme" />
    </div>
  );
}
