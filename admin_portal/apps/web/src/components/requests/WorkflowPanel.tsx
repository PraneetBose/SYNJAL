"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { fmtDate } from "@/components/ui/format";
import { apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { can, roleLabel } from "@/lib/permissions";
import { useAuth } from "@/providers/AuthProvider";
import type { IrrigationRequest, WorkflowEvent } from "@/types/domain";
import { AssignOfficialDialog } from "./AssignOfficialDialog";
import { isTicket } from "./category";
import { STAGES, stageLabel, stageOf } from "./workflow";

const textarea = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
type Dialog = "assign_dm" | "assign_sector" | "complete" | "verify" | "send_back" | null;

/** Stage tracker, the actions the signed-in role may take now, and the step history. UX only: the API and database re-check every step. */
export function WorkflowPanel({ request, events }: { request: IrrigationRequest; events: WorkflowEvent[] }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const stage = stageOf(request);
  const [open, setOpen] = useState<Dialog>(null);
  const [note, setNote] = useState("");
  const base = `/irrigation-requests/${encodeURIComponent(request.id)}`;

  const isAssignedDm = profile?.role === "district_magistrate" && request.assigned_dm_id === profile.id;
  const canAssignDm = can(profile, "requests:assign") && (stage === "new" || stage === "assigned_to_dm");
  const canSector = isAssignedDm && stage === "dm_approved";
  const canComplete = can(profile, "requests:execute") && stage === "sector_assigned" && (request.assigned_officer_id ? request.assigned_officer_id === profile?.id : profile?.role === request.sector_role);
  const canVerify = isAssignedDm && stage === "work_done";

  const run = useMutation({
    mutationFn: async (body: object) => apiFetch(`${base}/workflow`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: async () => { setOpen(null); setNote(""); await qc.invalidateQueries({ queryKey: [base] }); await qc.invalidateQueries({ queryKey: ["/irrigation-requests"] }); },
  });
  const close = (o: boolean) => { if (!o) { setOpen(null); run.reset(); } };
  const noteOk = note.trim().length >= 3;

  const reached = (key: string) => STAGES.findIndex((s) => s.key === key) <= STAGES.findIndex((s) => s.key === (stage === "rejected" ? "assigned_to_dm" : stage));

  return (
    <div className="space-y-4 rounded-xl border border-line bg-white p-5">
      <h2 className="text-sm font-semibold text-ink">Workflow</h2>
      {stage === "rejected" ? <p className="text-sm text-danger">Rejected by the District Magistrate.</p> : (
        <ol className="flex flex-wrap gap-2" aria-label="Workflow stages">
          {STAGES.map((s) => (
            <li key={s.key} aria-current={s.key === stage ? "step" : undefined}
              className={cn("flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium", reached(s.key) ? "bg-mint text-forest" : "bg-surface text-muted", s.key === stage && "ring-2 ring-brand")}>
              {reached(s.key) && s.key !== stage && <Check size={12} aria-hidden />}{s.label}
            </li>
          ))}
        </ol>
      )}
      <p className="text-sm text-muted">
        Current stage: <span className="font-medium text-ink">{stageLabel(stage)}</span>
        {request.sector_role && stage !== "new" && stage !== "assigned_to_dm" && stage !== "dm_approved" && <> · sector: <span className="font-medium text-ink">{roleLabel(request.sector_role)}</span></>}
      </p>
      {stage === "new" && !canAssignDm && <p className="text-sm text-muted">Waiting for a Super Admin to assign a District Magistrate.</p>}
      {stage === "assigned_to_dm" && !isAssignedDm && profile?.role === "district_magistrate" && <p className="text-sm text-muted">This request is not assigned to you; you can see it because it was escalated.</p>}

      <div className="flex flex-wrap gap-2">
        {canAssignDm && <Button onClick={() => setOpen("assign_dm")}>{stage === "new" ? "Assign District Magistrate" : "Reassign District Magistrate"}</Button>}
        {canSector && <Button onClick={() => setOpen("assign_sector")}>Assign official</Button>}
        {canComplete && <Button onClick={() => setOpen("complete")}>Mark work complete</Button>}
        {canVerify && <><Button onClick={() => setOpen("verify")}>Verify and resolve</Button><Button variant="secondary" onClick={() => setOpen("send_back")}>Send back</Button></>}
      </div>
      {request.execution_notes && stage !== "sector_assigned" && <p className="text-sm"><span className="font-medium">Work report:</span> {request.execution_notes}</p>}

      <AssignOfficialDialog key={`dm-${open === "assign_dm"}`} open={open === "assign_dm"} onOpenChange={close} pending={run.isPending} error={run.error?.message}
        title="Assign District Magistrate" description="Type the District Magistrate's name and email. An account is created if none exists. The farmer is told it is under review."
        confirmLabel="Assign" location={request.location} roles={["district_magistrate"]} defaultSubject={`SYNJAL: ${isTicket(request) ? "ticket" : "request"} ${request.id} assigned to you`}
        onSubmit={({ fullName, email, subject }) => run.mutate({ action: "ASSIGN_DM", fullName, email, subject })} />
      <AssignOfficialDialog key={`sec-${open === "assign_sector"}`} open={open === "assign_sector"} onOpenChange={close} pending={run.isPending} error={run.error?.message}
        title="Assign official" description="Type the official's name and email and pick the role. An account is created if none exists. Only that person sees and completes it."
        confirmLabel="Assign" location={request.location} roles={["electricity_officer", "officer", "municipality", "contractor", "operator"]} defaultSubject={`SYNJAL: ${isTicket(request) ? "ticket" : "request"} ${request.id} assigned to you for action`}
        onSubmit={({ fullName, email, role, subject }) => run.mutate({ action: "ASSIGN_SECTOR", fullName, email, role, subject })} />
      {([["complete", "Mark work complete", "Describe the work done (required)", "Submit report"], ["verify", "Verify and resolve", "Verification remarks (optional)", "Resolve"], ["send_back", "Send back to sector", "What must be redone (required)", "Send back"]] as const).map(([key, title, label, confirm]) => (
        <ConfirmDialog key={key} open={open === key} onOpenChange={close} pending={run.isPending} title={title} description={key === "verify" ? "Resolving tells the farmer the work is complete." : "Recorded in the request history."}
          confirmLabel={confirm} destructive={key === "send_back"}
          onConfirm={() => { if (key === "verify" || noteOk) run.mutate({ action: key === "complete" ? "COMPLETE_WORK" : key === "verify" ? "VERIFY" : "SEND_BACK", note: note.trim() || undefined }); }}>
          <label className="block text-sm font-medium text-ink">{label}<textarea className={`${textarea} mt-1.5`} rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          {key !== "verify" && !noteOk && <p className="mt-1 text-xs text-danger">At least 3 characters are required.</p>}
          {run.error && <p role="alert" className="mt-2 text-sm text-danger">{run.error.message}</p>}
        </ConfirmDialog>
      ))}

      {events.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">History</h3>
          <ul className="space-y-2 text-sm">
            {events.map((e) => (
              <li key={e.id} className="border-l-2 border-line pl-3">
                <span className="font-medium">{e.action.replace(/_/g, " ").toLowerCase()}</span> · {e.actor_name} ({roleLabel(e.actor_role)}) · <span className="text-muted">{fmtDate(e.created_at)}</span>
                {e.subject && <p className="text-ink">Subject: {e.subject}</p>}
                {e.note && <p className="text-muted">{e.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
