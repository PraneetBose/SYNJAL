"use client";

import { useParams } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { DetailList } from "@/components/ui/DetailList";
import { fmtDate, fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/states";
import { useItemQuery } from "@/hooks/useApi";
import type { FarmerDetail } from "@/types/domain";

type Req = FarmerDetail["requests"][number];
const reqCols: Column<Req>[] = [
  { key: "c", header: "Crop", cell: (r) => r.crop_name },
  { key: "h", header: "Requested (h)", cell: (r) => fmtNum(r.requested_hours), className: "text-right" },
  { key: "s", header: "Status", cell: (r) => <Badge>{r.status}</Badge> },
  { key: "t", header: "Submitted", cell: (r) => fmtDate(r.submitted_at) },
];

export default function FarmerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const q = useItemQuery<FarmerDetail>(`/farmers/${encodeURIComponent(id)}`);
  if (q.error) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-48 w-full" />;
  const { farmer: f, farms, crops, requests } = q.data;
  return (
    <div className="space-y-6">
      <PageHeader title={f.full_name} description={`Farmer ID ${f.farmer_id}`} />
      <div className="rounded-xl border border-line bg-white p-5">
        <DetailList items={[["Mobile", f.mobile], ["Email", f.email], ["District", f.district_name], ["Block", f.block_name], ["Gram panchayat", f.gram_panchayat], ["Village", f.village], ["Scheme", f.scheme_name], ["Verification", <Badge key="v" tone={f.verification_status === "verified" ? "success" : "warning"}>{f.verification_status}</Badge>]]} />
      </div>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-navy">Farms</h2>
        <DataTable columns={[{ key: "n", header: "Farm", cell: (r) => r.name }, { key: "a", header: "Area (acres)", cell: (r) => fmtNum(r.total_area_acres), className: "text-right" }, { key: "v", header: "Village", cell: (r) => r.village }]} rows={farms} rowKey={(r) => r.id} emptyTitle="No farms recorded" />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-navy">Crops</h2>
        <DataTable columns={[{ key: "c", header: "Crop", cell: (r) => r.crop_name }, { key: "s", header: "Season", cell: (r) => r.season }, { key: "g", header: "Stage", cell: (r) => r.current_stage_name }, { key: "a", header: "Active", cell: (r) => (r.active ? "Yes" : "No") }]} rows={crops} rowKey={(r) => r.id} emptyTitle="No crops recorded" />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-navy">Irrigation request history</h2>
        <DataTable columns={reqCols} rows={requests} rowKey={(r) => r.id} emptyTitle="No irrigation requests" />
      </section>
    </div>
  );
}
