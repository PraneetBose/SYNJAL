"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useSchemes } from "@/hooks/useSchemes";
import { apiFetch } from "@/lib/api-client";
import { can } from "@/lib/permissions";
import { useAuth } from "@/providers/AuthProvider";

interface Slot { requestId: string; pumpId: string; startMinute: number; endMinute: number }
interface Proposal { pumps: { id: string; name: string }[]; requests: number; slots: Slot[]; unscheduled: { requestId: string; reason: string }[] }
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const REASONS: Record<string, string> = { NO_PUMP_AVAILABLE: "No pump available", EXCEEDS_DAY_WINDOW: "Does not fit in 06:00–22:00", INVALID_HOURS: "No allocated hours" };

export default function SchedulerPage() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const schemes = useSchemes();
  const [schemeId, setSchemeId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notice, setNotice] = useState<string | null>(null);
  const base = `/scheduler/schemes/${encodeURIComponent(schemeId)}`;
  const proposal = useQuery({ queryKey: [base, "proposal", date], enabled: Boolean(schemeId && date), queryFn: async () => (await apiFetch<Proposal>(`${base}/proposal?date=${date}`)).data });
  const saved = useQuery({ queryKey: [base, "schedule", date], enabled: Boolean(schemeId && date), queryFn: async () => (await apiFetch<unknown[]>(`${base}/schedule?date=${date}`)).data });
  const save = useMutation({
    mutationFn: async () => (await apiFetch<{ saved: number }>(`${base}/schedule`, { method: "POST", body: JSON.stringify({ date }) })).data,
    onSuccess: async (r) => { setNotice(`Saved ${r.saved} slot(s).`); await qc.invalidateQueries({ queryKey: [base] }); },
  });
  const p = proposal.data;
  const pumpName = (id: string) => p?.pumps.find((x) => x.id === id)?.name ?? id;

  return (
    <div className="space-y-4">
      <PageHeader title="Smart Scheduler" description="Places already-approved requests onto available pumps, 06:00–22:00, by urgency then submission time. It never changes an approval." />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5 text-sm font-medium text-ink">Scheme
          <Select label="Scheme" value={schemeId} onChange={(e) => { setSchemeId(e.target.value); setNotice(null); }}>
            <option value="">Select a scheme</option>{schemes.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
        <Field label="Date" type="date" value={date} onChange={(e) => { setDate(e.target.value); setNotice(null); }} />
      </div>
      {!schemeId && <EmptyState title="Select a scheme" description="A proposal is computed from that scheme's approved requests and available pumps." />}
      {proposal.error && <ErrorState message={proposal.error.message} onRetry={() => proposal.refetch()} />}
      {p && (
        <div className="space-y-3">
          <div className="flex items-center gap-2"><Badge tone="info">Proposal — not saved</Badge><span className="text-sm text-muted">{p.requests} approved request(s), {p.pumps.length} available pump(s)</span></div>
          {p.slots.length === 0 ? <EmptyState title="Nothing to schedule" description="There are no approved requests with allocated hours, or no pump is available." /> : (
            <div className="overflow-x-auto rounded-xl border border-line bg-white"><table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-surface text-xs uppercase text-muted"><tr><th className="px-4 py-3">Pump</th><th className="px-4 py-3">Request</th><th className="px-4 py-3">Start</th><th className="px-4 py-3">End</th></tr></thead>
              <tbody className="divide-y divide-line">{p.slots.map((s) => <tr key={s.requestId}><td className="px-4 py-3">{pumpName(s.pumpId)}</td><td className="px-4 py-3">{s.requestId}</td><td className="px-4 py-3">{hhmm(s.startMinute)}</td><td className="px-4 py-3">{hhmm(s.endMinute)}</td></tr>)}</tbody>
            </table></div>
          )}
          {p.unscheduled.length > 0 && <ul className="text-sm text-muted">{p.unscheduled.map((u) => <li key={u.requestId}>Request {u.requestId}: {REASONS[u.reason] ?? u.reason}</li>)}</ul>}
          {saved.data && saved.data.length > 0 && <p className="text-sm text-muted">{saved.data.length} slot(s) are already saved for this date.</p>}
          {can(profile, "schedules:write") && p.slots.length > 0 && <Button disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Saving…" : "Save this schedule"}</Button>}
          {notice && <p role="status" className="text-sm text-success">{notice}</p>}
          {save.error && <p role="alert" className="text-sm text-danger">{save.error.message}</p>}
        </div>
      )}
    </div>
  );
}
