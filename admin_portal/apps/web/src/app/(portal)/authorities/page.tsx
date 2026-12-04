"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { usePagedQuery } from "@/hooks/useApi";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { can, roleLabel } from "@/lib/permissions";
import { useAuth } from "@/providers/AuthProvider";
import type { Authority } from "@/types/domain";

const SUBORDINATE = ["municipality", "contractor", "officer", "electricity_officer", "operator"];
const ALL_ROLES = ["super_admin", "district_magistrate", ...SUBORDINATE];

export default function AuthoritiesPage() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: "", fullName: "", role: "officer", districtId: "" });
  const [notice, setNotice] = useState<string | null>(null);
  const isSuper = profile?.role === "super_admin";
  const canCreate = can(profile, "authorities:create");
  const q = usePagedQuery<Authority>("/authorities", { page, limit: 25 });
  const districts = useQuery({ queryKey: ["/districts"], enabled: isSuper && open, queryFn: async () => (await apiFetch<{ id: string; name: string }[]>("/districts")).data });
  const refresh = () => qc.invalidateQueries({ queryKey: ["/authorities"] });

  const create = useMutation({
    mutationFn: async () => (await apiFetch<{ invitationSent: boolean }>("/authorities", { method: "POST", body: JSON.stringify({ ...form, districtId: form.role === "super_admin" || !isSuper ? undefined : form.districtId }) })).data,
    onSuccess: async (r) => {
      setOpen(false); setForm({ email: "", fullName: "", role: "officer", districtId: "" });
      setNotice(r.invitationSent ? "Account created. A single-use link to set a password was emailed." : "Account created, but the invitation email could not be sent. Use “Resend invite”.");
      await refresh();
    },
  });
  const toggle = useMutation({
    mutationFn: async (a: Authority) => apiFetch(`/authorities/${a.id}/active`, { method: "PATCH", body: JSON.stringify({ isActive: !a.is_active }) }),
    onSuccess: refresh,
  });
  const resend = useMutation({
    mutationFn: async (a: Authority) => (await apiFetch<{ invitationSent: boolean }>(`/authorities/${a.id}/invite`, { method: "POST" })).data,
    onSuccess: (r) => setNotice(r.invitationSent ? "Invitation email sent." : "The email could not be sent. Try again later."),
  });

  const columns: Column<Authority>[] = [
    { key: "n", header: "Name", cell: (a) => <span className="font-medium">{a.full_name}</span> },
    { key: "e", header: "Email", cell: (a) => a.email ?? "—" },
    { key: "r", header: "Role", cell: (a) => roleLabel(a.role) },
    { key: "d", header: "District", cell: (a) => a.district_id ?? "All" },
    { key: "s", header: "Status", cell: (a) => <Badge tone={a.is_active ? "success" : "neutral"}>{a.is_active ? "Active" : "Deactivated"}</Badge> },
    ...(canCreate ? [{ key: "x", header: "Actions", cell: (a: Authority) => a.id === profile?.id ? "—" : (
      <div className="flex gap-2">
        <Button variant="secondary" disabled={toggle.isPending} onClick={() => toggle.mutate(a)}>{a.is_active ? "Deactivate" : "Activate"}</Button>
        <Button variant="ghost" disabled={resend.isPending} onClick={() => resend.mutate(a)}>Resend invite</Button>
      </div>) }] : []),
  ];

  const roles = isSuper ? ALL_ROLES : SUBORDINATE;
  const needsDistrict = isSuper && form.role !== "super_admin";
  const valid = form.email.includes("@") && form.fullName.trim().length >= 2 && (!needsDistrict || form.districtId);

  return (
    <div className="space-y-4">
      <PageHeader title="User Management" description="Officials are provisioned by invitation only; there is no public sign-up." />
      {canCreate && <div><Button onClick={() => { create.reset(); setOpen(true); }}>Add official</Button></div>}
      {notice && <p role="status" className="rounded-lg border border-line bg-mint/40 px-3 py-2 text-sm text-ink">{notice}</p>}
      {(toggle.error || resend.error) && <p role="alert" className="text-sm text-danger">{(toggle.error ?? resend.error)?.message}</p>}
      <DataTable columns={columns} rows={q.data?.rows} rowKey={(a) => a.id} loading={q.isLoading} error={q.error?.message} onRetry={() => q.refetch()} emptyTitle="No officials yet" />
      {q.data && <Pagination meta={q.data.meta} onPageChange={setPage} />}
      <ConfirmDialog open={open} onOpenChange={setOpen} pending={create.isPending} title="Add official" confirmLabel="Create and send invitation"
        description="They receive a single-use link to set their own password. No password is ever emailed." onConfirm={() => { if (valid) create.mutate(); }}>
        <div className="space-y-3">
          <Field label="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Field label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <div className="flex flex-col gap-1.5 text-sm font-medium text-ink">Role
            <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}</Select>
          </div>
          {needsDistrict && (
            <div className="flex flex-col gap-1.5 text-sm font-medium text-ink">District
              <Select label="District" value={form.districtId} onChange={(e) => setForm({ ...form, districtId: e.target.value })}>
                <option value="">Select a district</option>{districts.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
          )}
          {!isSuper && <p className="text-xs text-muted">The account is created in your district.</p>}
          {create.error && <p role="alert" className="text-sm text-danger">{create.error.message}</p>}
        </div>
      </ConfirmDialog>
    </div>
  );
}
