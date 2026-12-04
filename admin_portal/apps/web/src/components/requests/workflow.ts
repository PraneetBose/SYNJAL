export const STAGES = [
  { key: "new", label: "Submitted" },
  { key: "assigned_to_dm", label: "With District Magistrate" },
  { key: "dm_approved", label: "Approved" },
  { key: "sector_assigned", label: "Sector assigned" },
  { key: "work_done", label: "Work done" },
  { key: "resolved", label: "Resolved" },
] as const;

export const stageOf = (r: { workflow_stage?: string | null }) => r.workflow_stage ?? "new";
export const stageLabel = (key: string) => (key === "rejected" ? "Rejected" : (STAGES.find((s) => s.key === key)?.label ?? key));

export const SECTORS = [
  ["municipality", "Municipality"], ["contractor", "Contractor"], ["officer", "Officer"], ["electricity_officer", "Electricity Officer"], ["operator", "Operator"],
] as const;
