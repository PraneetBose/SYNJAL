"use client";

import { useParams } from "next/navigation";
import { isTicket } from "@/components/requests/category";
import { WorkflowPanel } from "@/components/requests/WorkflowPanel";
import { stageOf } from "@/components/requests/workflow";
import { useAuth } from "@/providers/AuthProvider";
import type { WorkflowEvent } from "@/types/domain";
import { DecisionPanel } from "@/components/requests/DecisionPanel";
import { Badge } from "@/components/ui/Badge";
import { DetailList } from "@/components/ui/DetailList";
import { fmtDate, fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/states";
import { useItemQuery } from "@/hooks/useApi";
import type { IrrigationRequest } from "@/types/domain";

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const q = useItemQuery<IrrigationRequest & { scheme: { id: string; name: string; code: string } | null; events?: WorkflowEvent[] }>(`/irrigation-requests/${encodeURIComponent(id)}`);
  if (q.error) return <ErrorState message={q.error.message} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-48 w-full" />;
  const r = q.data;
  const ticket = isTicket(r);
  return (
    <div className="space-y-6">
      <PageHeader title={`${ticket ? "Ticket" : "Request"} ${r.id}`} description={`${r.crop_name} · ${r.farmer_name}`} />
      <div className="rounded-xl border border-line bg-white p-5">
        <DetailList items={[
          ["Type", <Badge key="k" tone={ticket ? "info" : "neutral"}>{ticket ? "Electricity ticket" : "Water request"}</Badge>],
          ["Status", <Badge key="s">{r.status}</Badge>],
          ["Scheme", r.scheme?.name],
          ...(ticket
            ? [["Issue type", r.crop_stage], ["Subject", r.crop_name], ["Description", r.appeal_details ?? r.notes]]
            : [["Crop stage", r.crop_stage], ["Requested duration", `${fmtNum(r.requested_hours)} h`], ["Estimated volume", `${fmtNum(r.estimated_volume_litres)} L`], ["Farmer notes", r.notes]]),
          ["Urgency", r.urgency],
          ["Submitted", fmtDate(r.submitted_at)],
          ...((r.escalation_level ?? 0) > 0 ? [["Escalation", `Level ${r.escalation_level}`]] : []),
          ["Reviewed by", r.officer_name],
          ["Reviewed at", fmtDate(r.reviewed_at)],
          ...(ticket ? [] : [["Allocated", r.allocated_hours === null ? "—" : `${fmtNum(r.allocated_hours)} h / ${fmtNum(r.allocated_volume_litres)} L`]]),
          ["Decision remarks", r.decision_reason],
          ...(r.review_note ? [["Review note", r.review_note]] : []),
        ] as [string, React.ReactNode][]} />
      </div>
      <WorkflowPanel request={r} events={r.events ?? []} />
      {stageOf(r) === "assigned_to_dm" && (profile?.role === "super_admin" || r.assigned_dm_id === profile?.id) && <DecisionPanel request={r} />}
    </div>
  );
}
