"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isTicket } from "@/components/requests/category";
import { stageLabel, stageOf } from "@/components/requests/workflow";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fmtDate, fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { usePagedQuery } from "@/hooks/useApi";
import { cn } from "@/lib/cn";
import type { IrrigationRequest } from "@/types/domain";

const TABS = [
  { key: "all", label: "All", params: {} },
  { key: "water", label: "Water Requests", params: { category: "water" } },
  { key: "electricity", label: "Tickets / Electricity", params: { category: "electricity" } },
  { key: "new", label: "Unassigned", params: { stage: "new" } },
  { key: "escalated", label: "Escalated", params: { escalated: "true" } },
] as const;

const columns: Column<IrrigationRequest>[] = [
  { key: "id", header: "Request", cell: (r) => r.id },
  { key: "k", header: "Type", cell: (r) => <Badge tone={isTicket(r) ? "info" : "neutral"}>{isTicket(r) ? "Electricity ticket" : "Water"}</Badge> },
  { key: "f", header: "Farmer", cell: (r) => r.farmer_name },
  // For tickets crop_name is the subject and crop_stage the issue type; the 1 h / 0 L fields are placeholders and are never shown.
  { key: "c", header: "Crop / Subject", cell: (r) => r.crop_name },
  { key: "d", header: "Detail", cell: (r) => (isTicket(r) ? r.crop_stage : `${fmtNum(r.requested_hours)} h requested`), className: "text-muted" },
  { key: "u", header: "Urgency", cell: (r) => r.urgency },
  { key: "w", header: "Stage", cell: (r) => stageLabel(stageOf(r)) },
  { key: "s", header: "Status", cell: (r) => <span className="flex items-center gap-1"><Badge>{r.status}</Badge>{(r.escalation_level ?? 0) > 0 && <Badge tone={(r.escalation_level ?? 0) >= 2 ? "danger" : "warning"}>{`L${r.escalation_level}`}</Badge>}</span> },
  { key: "t", header: "Submitted", cell: (r) => fmtDate(r.submitted_at) },
  { key: "o", header: "Officer", cell: (r) => r.officer_name ?? "—" },
];

export default function RequestsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");
  const params = TABS.find((t) => t.key === tab)!.params;
  const q = usePagedQuery<IrrigationRequest>("/irrigation-requests", { ...params, page, limit: 20 });
  return (
    <div className="space-y-4">
      <PageHeader title="Requests & Tickets" description="Water requests and electricity tickets raised by farmers in your jurisdiction." />
      <div role="tablist" aria-label="Request type" className="flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => { setTab(t.key); setPage(1); }}
            className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium transition", tab === t.key ? "border-brand text-forest" : "border-transparent text-muted hover:text-ink")}>
            {t.label}
          </button>
        ))}
      </div>
      <DataTable columns={columns} rows={q.data?.rows} rowKey={(r) => r.id} loading={q.isLoading} error={q.error?.message} onRetry={() => q.refetch()} onRowClick={(r) => router.push(`/irrigation-requests/${encodeURIComponent(r.id)}`)} emptyTitle="Nothing here yet" emptyDescription="Requests and tickets submitted from the farmer app will appear here." />
      {q.data && <Pagination meta={q.data.meta} onPageChange={setPage} />}
    </div>
  );
}
