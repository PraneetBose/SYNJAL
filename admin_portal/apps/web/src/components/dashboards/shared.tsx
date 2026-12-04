import { Info } from "lucide-react";
import { roleLabel } from "@/lib/permissions";

export function DashboardHeader({ role, jurisdiction, preview }: { role: string; jurisdiction: string; preview?: boolean }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold text-navy">{roleLabel(role)} dashboard</h1>
        <span className="rounded-full bg-mint px-3 py-0.5 text-xs font-medium text-forest">{jurisdiction}</span>
      </div>
      {preview && <p role="status" className="mt-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-xs font-medium text-[#8a5a0b]">Preview as Super Admin: this shows the layout of the {roleLabel(role)} dashboard using your own (all-district) access. It is not a view of any user&apos;s account.</p>}
    </div>
  );
}

/** For widgets whose data model does not exist yet. Never shows invented numbers. */
export function NotAvailableCard({ title, reason }: { title: string; reason: string }) {
  return (
    <div className="flex gap-3 rounded-xl border border-dashed border-line bg-white p-4 text-sm">
      <Info size={18} className="mt-0.5 shrink-0 text-muted" aria-hidden />
      <div><p className="font-semibold text-ink">{title}</p><p className="mt-0.5 text-muted">{reason}</p></div>
    </div>
  );
}
