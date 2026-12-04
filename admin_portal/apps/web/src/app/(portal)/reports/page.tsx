"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { fmtNum } from "@/components/ui/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { StatCard } from "@/components/ui/StatCard";
import { ErrorState } from "@/components/ui/states";
import { useSchemes } from "@/hooks/useSchemes";
import { apiFetch } from "@/lib/api-client";

interface Summary {
  truncated: boolean;
  requests: { total: number; byStatus: Record<string, number>; decided: number; approvalRate: number | null; avgHoursToDecision: number | null; escalated: number };
  allocation: { approvedRequests: number; allocatedHours: number; allocatedVolumeLitres: number };
  waterEnergy: { audits: number; waterPumpedLitres: number; waterDeliveredLitres: number; energyKwh: number; energyIntensityKwhPer1000L: number | null; lossPercent: number | null; skippedInvalidAudits: number };
}
const toIso = (d: string, end = false) => (d ? `${d}T${end ? "23:59:59" : "00:00:00"}Z` : undefined);

export default function ReportsPage() {
  const schemes = useSchemes();
  const [schemeId, setSchemeId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const qs = new URLSearchParams();
  if (schemeId) qs.set("schemeId", schemeId);
  if (from) qs.set("from", toIso(from)!);
  if (to) qs.set("to", toIso(to, true)!);
  const suffix = qs.toString() ? `?${qs}` : "";
  const q = useQuery({ queryKey: ["/reports/summary", suffix], queryFn: async () => (await apiFetch<Summary>(`/reports/summary${suffix}`)).data });
  const d = q.data;

  async function exportCsv() {
    setExporting(true); setExportError(null);
    try {
      // The CSV endpoint needs the bearer token, so fetch through the API client's headers and download as a blob.
      const { supabase } = await import("@/lib/supabase");
      const { publicEnv } = await import("@/lib/env");
      const { data } = await supabase.auth.getSession();
      const res = await fetch(`${publicEnv.apiBaseUrl}/reports/requests.csv${suffix}`, { headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
      if (!res.ok) throw new Error(res.status === 403 ? "You do not have permission to export." : "Export failed.");
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: "irrigation-requests.csv" });
      a.click(); URL.revokeObjectURL(url);
    } catch (e) { setExportError(e instanceof Error ? e.message : "Export failed."); } finally { setExporting(false); }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Reports" description="Computed from stored requests and audit records in your jurisdiction. Nothing here is estimated." />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5 text-sm font-medium text-ink">Scheme
          <Select label="Scheme" value={schemeId} onChange={(e) => setSchemeId(e.target.value)}><option value="">All schemes</option>{schemes.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
        </div>
        <Field label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Field label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <Button variant="secondary" disabled={exporting} onClick={exportCsv}>{exporting ? "Exporting…" : "Export requests (CSV)"}</Button>
      </div>
      {exportError && <p role="alert" className="text-sm text-danger">{exportError}</p>}
      {q.error && <ErrorState message={q.error.message} onRetry={() => q.refetch()} />}
      {d?.truncated && <p role="status" className="text-sm text-warning">Results are limited to the most recent 5,000 requests; narrow the dates.</p>}
      <section aria-label="Requests" className="space-y-2">
        <h2 className="text-sm font-semibold text-ink">Requests</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Requests" value={d ? fmtNum(d.requests.total) : "—"} loading={q.isLoading} />
          <StatCard label="Approval rate" value={d?.requests.approvalRate == null ? "—" : fmtNum(d.requests.approvalRate * 100)} unit="%" hint="of decided requests" loading={q.isLoading} />
          <StatCard label="Avg time to decision" value={fmtNum(d?.requests.avgHoursToDecision)} unit="h" loading={q.isLoading} />
          <StatCard label="Escalated" value={d ? fmtNum(d.requests.escalated) : "—"} loading={q.isLoading} />
        </div>
      </section>
      <section aria-label="Allocation" className="space-y-2">
        <h2 className="text-sm font-semibold text-ink">Approved allocation</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="Approved requests" value={d ? fmtNum(d.allocation.approvedRequests) : "—"} loading={q.isLoading} />
          <StatCard label="Allocated hours" value={d ? fmtNum(d.allocation.allocatedHours) : "—"} unit="h" loading={q.isLoading} />
          <StatCard label="Allocated volume" value={d ? fmtNum(d.allocation.allocatedVolumeLitres) : "—"} unit="L" loading={q.isLoading} />
        </div>
      </section>
      <section aria-label="Water and energy" className="space-y-2">
        <h2 className="text-sm font-semibold text-ink">Water and energy (stored audits)</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="Loss" value={fmtNum(d?.waterEnergy.lossPercent)} unit="%" hint={d ? `${d.waterEnergy.audits} audit(s)` : undefined} loading={q.isLoading} />
          <StatCard label="Energy intensity" value={fmtNum(d?.waterEnergy.energyIntensityKwhPer1000L)} unit="kWh / 1000 L" loading={q.isLoading} />
          <StatCard label="Audits excluded" value={d ? fmtNum(d.waterEnergy.skippedInvalidAudits) : "—"} hint="zero or inconsistent data" loading={q.isLoading} />
        </div>
      </section>
    </div>
  );
}
