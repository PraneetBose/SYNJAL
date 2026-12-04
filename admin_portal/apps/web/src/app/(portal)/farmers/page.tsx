"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { usePagedQuery } from "@/hooks/useApi";
import type { FarmerListItem } from "@/types/domain";

const columns: Column<FarmerListItem>[] = [
  { key: "id", header: "Farmer ID", cell: (f) => f.farmer_id },
  { key: "n", header: "Name", cell: (f) => <span className="font-medium">{f.full_name}</span> },
  { key: "m", header: "Mobile", cell: (f) => f.mobile },
  { key: "d", header: "District", cell: (f) => f.district_name ?? "—" },
  { key: "v", header: "Village", cell: (f) => f.village },
  { key: "s", header: "Scheme", cell: (f) => f.scheme_name ?? "—" },
  { key: "vs", header: "Verification", cell: (f) => <Badge tone={f.verification_status === "verified" ? "success" : "warning"}>{f.verification_status}</Badge> },
];

export default function FarmersPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const query = usePagedQuery<FarmerListItem>("/farmers", { q, status, page, limit: 20 });
  return (
    <div className="space-y-4">
      <PageHeader title="Farmers" description="Search by Farmer ID, name, mobile or email. Opening a profile is recorded in the audit log." />
      <div className="flex flex-wrap gap-3">
        <div className="min-w-64 flex-1">
          <SearchInput label="Search farmers" placeholder="Farmer ID, name, mobile or email" value={q} onChange={(v) => { setQ(v); setPage(1); }} />
        </div>
        <Select label="Verification status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
        </Select>
      </div>
      <DataTable columns={columns} rows={query.data?.rows} rowKey={(f) => f.id} loading={query.isLoading} error={query.error?.message} onRetry={() => query.refetch()} onRowClick={(f) => router.push(`/farmers/${encodeURIComponent(f.farmer_id)}`)} emptyTitle="No farmers match your search" />
      {query.data && <Pagination meta={query.data.meta} onPageChange={setPage} />}
    </div>
  );
}
