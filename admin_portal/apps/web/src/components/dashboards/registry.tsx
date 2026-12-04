import { DistrictDashboard } from "./DistrictDashboard";
import { SuperAdminDashboard } from "./SuperAdminDashboard";

export const DASHBOARD_ROLES = ["super_admin", "district_magistrate", "municipality", "officer", "contractor", "electricity_officer", "operator"] as const;
export const isDashboardRole = (v: string | null | undefined): v is (typeof DASHBOARD_ROLES)[number] => DASHBOARD_ROLES.includes(v as never);

/**
 * One component per role. Only the Super Admin dashboard is dedicated so far; the others share the interim district
 * dashboard until their phases land (docs/ROLE_BASED_DASHBOARD_IMPLEMENTATION_PLAN.md). Rendering a component grants
 * nothing: every number comes from an API call the server authorises with the caller's own token.
 */
export function DashboardFor({ role }: { role: string }) {
  return role === "super_admin" ? <SuperAdminDashboard /> : <DistrictDashboard role={role} />;
}
