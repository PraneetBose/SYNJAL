"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { isTicket } from "./category";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { apiFetch } from "@/lib/api-client";
import { can } from "@/lib/permissions";
import { useAuth } from "@/providers/AuthProvider";
import type { IrrigationRequest } from "@/types/domain";

type Mode = "APPROVED" | "REJECTED" | "REVIEWED_NO_CHANGE";
const OPEN = ["submitted", "under_review"];
const textarea = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

/** UX only: the API re-checks permission, jurisdiction and that the request is still open. */
export function DecisionPanel({ request }: { request: IrrigationRequest }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const ticket = isTicket(request);
  const [mode, setMode] = useState<Mode | null>(null);
  const [hours, setHours] = useState(String(request.requested_hours));
  const [volume, setVolume] = useState(String(request.estimated_volume_litres));
  const [text, setText] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const body =
        mode === "APPROVED" && ticket ? { decision: mode, remarks: text || undefined }
        : mode === "APPROVED" ? { decision: mode, allocatedHours: Number(hours), allocatedVolumeLitres: Number(volume), remarks: text || undefined }
        : mode === "REJECTED" ? { decision: mode, reason: text }
        : { decision: mode, note: text || undefined };
      return apiFetch(`/irrigation-requests/${encodeURIComponent(request.id)}/decision`, { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: async () => {
      setMode(null); setText("");
      await qc.invalidateQueries({ queryKey: [`/irrigation-requests/${encodeURIComponent(request.id)}`] });
      await qc.invalidateQueries({ queryKey: ["/irrigation-requests"] });
    },
  });

  if (!can(profile, "requests:review")) return null;
  if (!OPEN.includes(request.status)) return <p className="text-sm text-muted">This request has been decided; no further action is available.</p>;

  const invalid = mode === "REJECTED" ? text.trim().length < 3 : mode === "APPROVED" && !ticket ? !(Number(hours) > 0 && Number(volume) > 0) : false;
  const close = (o: boolean) => { if (!o) { setMode(null); mutation.reset(); } };

  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <h2 className="text-sm font-semibold text-ink">District Magistrate decision</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => setMode("APPROVED")}>{ticket ? "Accept ticket" : "Approve"}</Button>
        <Button variant="danger" onClick={() => setMode("REJECTED")}>Reject</Button>
        <Button variant="secondary" onClick={() => setMode("REVIEWED_NO_CHANGE")}>Make no changes</Button>
      </div>
      <ConfirmDialog
        open={mode !== null} onOpenChange={close} pending={mutation.isPending} destructive={mode === "REJECTED"}
        title={mode === "APPROVED" ? (ticket ? "Accept ticket" : "Approve request") : mode === "REJECTED" ? "Reject request" : "Mark as reviewed, no change"}
        description={mode === "REVIEWED_NO_CHANGE" ? "Records that you reviewed it. The request stays open and the farmer is not notified." : "The farmer is notified in the app."}
        confirmLabel={mode === "APPROVED" ? (ticket ? "Accept" : "Approve") : mode === "REJECTED" ? "Reject" : "Record review"}
        onConfirm={() => { if (!invalid) mutation.mutate(); }}
      >
        <div className="space-y-3">
          {mode === "APPROVED" && !ticket && (<>
            <Field label="Allocated hours" type="number" min="0" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} />
            <Field label="Allocated volume (litres)" type="number" min="0" value={volume} onChange={(e) => setVolume(e.target.value)} />
          </>)}
          <label className="block text-sm font-medium text-ink">
            {mode === "REJECTED" ? "Reason (required)" : "Remarks (optional)"}
            <textarea className={`${textarea} mt-1.5`} rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          {invalid && <p className="text-xs text-danger">{mode === "REJECTED" ? "A reason of at least 3 characters is required." : "Allocation must be positive."}</p>}
          {mutation.error && <p role="alert" className="text-sm text-danger">{mutation.error.message}</p>}
        </div>
      </ConfirmDialog>
    </div>
  );
}
