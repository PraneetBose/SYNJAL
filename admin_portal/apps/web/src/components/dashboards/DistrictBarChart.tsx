"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DistrictRollup } from "@/types/domain";

/** Plots the stored per-district counts as returned by the API. The table beside it carries the same numbers. */
export default function DistrictBarChart({ rows }: { rows: DistrictRollup[] }) {
  const data = rows.map((d) => ({ name: d.name, "Open requests": d.openRequests, "Escalated L1": d.escalatedL1, "Escalated L2": d.escalatedL2 }));
  return (
    <div className="h-72 w-full" role="img" aria-label="Open and escalated requests per district">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#dfe6e0" strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="Open requests" fill="#23865a" />
          <Bar dataKey="Escalated L1" fill="#e7a23b" />
          <Bar dataKey="Escalated L2" fill="#d9534f" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
