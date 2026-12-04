"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { Badge, DataOriginBadge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fmtDate, fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useItemQuery } from "@/hooks/useApi";
import type { Pump, Telemetry } from "@/types/domain";

const TelemetryChart = dynamic(() => import("@/components/charts/TelemetryChart"), { ssr: false, loading: () => <Skeleton className="h-72 w-full" /> });

const columns: Column<Telemetry>[] = [
  { key: "t", header: "Time", cell: (r) => fmtDate(r.timestamp) },
  { key: "o", header: "Source", cell: (r) => (r.dataOrigin === "UNSPECIFIED" ? <Badge tone="warning">Source not recorded</Badge> : <DataOriginBadge origin={r.dataOrigin} />) },
  { key: "p", header: "Power (kW)", cell: (r) => fmtNum(r.power_kw), className: "text-right" },
  { key: "f", header: "Flow (L/s)", cell: (r) => fmtNum(r.flow_rate_lps), className: "text-right" },
  { key: "b", header: "Pressure (bar)", cell: (r) => fmtNum(r.delivery_pressure_bar), className: "text-right" },
  { key: "m", header: "Motor temp (°C)", cell: (r) => fmtNum(r.motor_temp_celsius), className: "text-right" },
];

export default function PumpDetailPage() {
  const { id } = useParams<{ id: string }>();
  const q = useItemQuery<{ pump: Pump; readings: Telemetry[] }>(`/pumps/${encodeURIComponent(id)}/telemetry?limit=100`);
  if (q.error) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-64 w-full" />;
  const { pump, readings } = q.data;
  return (
    <div className="space-y-6">
      <PageHeader title={pump.name} description={`Registered status: ${pump.status} · rating ${fmtNum(pump.rating_kw)} kW`} />
      {readings.length === 0 ? (
        <EmptyState title="No telemetry recorded" description="No readings have been stored for this pump. Nothing is estimated in their place." />
      ) : (
        <>
          <div className="rounded-xl border border-line bg-white p-4"><TelemetryChart readings={readings} /></div>
          <DataTable columns={columns} rows={readings} rowKey={(r) => String(r.id)} />
        </>
      )}
    </div>
  );
}
