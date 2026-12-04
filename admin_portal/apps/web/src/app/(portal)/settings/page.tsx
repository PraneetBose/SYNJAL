"use client";

import { DetailList } from "@/components/ui/DetailList";
import { PageHeader } from "@/components/ui/PageHeader";
import { roleLabel } from "@/lib/permissions";
import { useAuth } from "@/providers/AuthProvider";

export default function SettingsPage() {
  const { profile } = useAuth();
  if (!profile) return null;
  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Your account as recorded by the SYNJAL API." />
      <div className="rounded-xl border border-line bg-white p-5">
        <DetailList items={[["Name", profile.fullName], ["Email", profile.email], ["Role", roleLabel(profile.role)], ["Jurisdiction", profile.districtId ? "Assigned district" : "All districts"]]} />
      </div>
      <p className="text-sm text-muted">To change your password, use “Forgot password” on the sign-in page.</p>
    </div>
  );
}
