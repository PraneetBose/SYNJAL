'use client';

import React from 'react';
import { useDataStore } from '@/features/store/dataStore';
import {
  HeartPulse,
  TrendingDown,
  Droplets,
  Zap,
  Leaf,
  Info,
  Award,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export default function HealthPage() {
  const { healthScores } = useDataStore();

  const totalWaterSavedMl = (
    healthScores.reduce((acc, h) => acc + h.waterSavedLitres, 0) / 1000000
  ).toFixed(2);

  const totalEnergySavedKwh = healthScores.reduce((acc, h) => acc + h.energySavedKwh, 0);
  const totalMoneySavedInr = healthScores.reduce((acc, h) => acc + h.moneySavedInr, 0);
  const totalCo2AvoidedKg = healthScores.reduce((acc, h) => acc + h.co2AvoidedKg, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
            Scheme Health Scores & Savings Counter
          </h1>
          <p className="text-xs text-[#718078]">
            Statewide executive scorecard • Water-Energy conservation quantified against documented 2024 unoptimized baseline
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#DCEFE3] px-3.5 py-1 text-xs font-bold text-[#123D2C]">
            Grid Factor: 0.82 kg CO₂/kWh (CEA Baseline)
          </span>
        </div>
      </div>

      {/* Aggregate Savings Counter Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {/* Money Saved */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#718078]">
            <span>Net Financial Savings</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCEFE3] text-[#123D2C]">
              ₹
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-bold font-mono text-[#123D2C]">
              ₹{totalMoneySavedInr.toLocaleString()}
            </span>
          </div>
          <p className="mt-2 text-xs text-[#23865A]">Pumping bill savings across schemes</p>
        </div>

        {/* Water Saved */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#718078]">
            <span>Water Conserved</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6F1] text-[#23865A]">
              <Droplets className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-bold font-mono text-[#17251D]">
              {totalWaterSavedMl}
            </span>
            <span className="text-sm font-semibold text-[#718078]">Million Litres</span>
          </div>
          <p className="mt-2 text-xs text-[#23865A]">Reduced over-irrigation wastage</p>
        </div>

        {/* Energy Saved */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#718078]">
            <span>Electricity Saved</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-bold font-mono text-[#17251D]">
              {totalEnergySavedKwh.toLocaleString()}
            </span>
            <span className="text-sm font-semibold text-[#718078]">kWh</span>
          </div>
          <p className="mt-2 text-xs text-[#718078]">Shifted to off-peak tariff hours</p>
        </div>

        {/* CO2 Avoided */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#718078]">
            <span>CO₂ Emissions Avoided</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCEFE3] text-[#23865A]">
              <Leaf className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-bold font-mono text-[#23865A]">
              {totalCo2AvoidedKg.toLocaleString()}
            </span>
            <span className="text-sm font-semibold text-[#718078]">kg CO₂e</span>
          </div>
          <p className="mt-2 text-xs text-[#718078]">Calculated per CEA Grid Factor</p>
        </div>
      </div>

      {/* Health Score Methodology & Factor Breakdown */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#E3EAE5] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#17251D]">
              Departmental Scheme Health Score Formula (100 Point Scale)
            </h2>
            <p className="text-xs text-[#718078]">
              Standardized composite index used for scheme prioritization and rehabilitation funding
            </p>
          </div>
          <span className="rounded bg-[#EFF4F0] px-3 py-1 text-xs font-mono font-bold text-[#123D2C]">
            W_Composite = Σ (0.25 × Factor_i)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3 space-y-1">
            <span className="font-bold text-[#17251D]">1. Pump Availability (25 Pts)</span>
            <p className="text-[#718078]">
              Operational runtime vs unscheduled downtime trips and fault duration.
            </p>
          </div>
          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3 space-y-1">
            <span className="font-bold text-[#17251D]">2. Energy Efficiency (25 Pts)</span>
            <p className="text-[#718078]">
              Actual Specific Energy Consumption vs design benchmark (0.28 kWh/kL).
            </p>
          </div>
          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3 space-y-1">
            <span className="font-bold text-[#17251D]">3. Distribution Efficiency (25 Pts)</span>
            <p className="text-[#718078]">
              Conveyance losses in canals and pipe networks (target: &lt;15% loss).
            </p>
          </div>
          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3 space-y-1">
            <span className="font-bold text-[#17251D]">4. Request Fulfilment (25 Pts)</span>
            <p className="text-[#718078]">
              Percentage of verified farmer critical requests met within schedule window.
            </p>
          </div>
        </div>
      </div>

      {/* Scheme Rankings Table */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-base text-[#17251D]">
          Statewide Scheme Standings & Verified Savings
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3EAE5] text-[#718078]">
                <th className="py-2.5 font-semibold">Rank</th>
                <th className="py-2.5 font-semibold">Scheme Name</th>
                <th className="py-2.5 font-semibold">District</th>
                <th className="py-2.5 font-semibold">Composite Health</th>
                <th className="py-2.5 font-semibold">Factor Breakdown (Avail / Energy / Dist / Req)</th>
                <th className="py-2.5 font-semibold">Water Saved</th>
                <th className="py-2.5 font-semibold">Energy Saved</th>
                <th className="py-2.5 font-semibold">Financial Savings</th>
                <th className="py-2.5 font-semibold">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE5]">
              {healthScores.map((h, idx) => (
                <tr key={h.schemeId} className="hover:bg-[#F6F8F4]">
                  <td className="py-3 font-bold text-[#123D2C]">#{idx + 1}</td>
                  <td className="py-3 font-medium text-[#17251D]">{h.schemeName}</td>
                  <td className="py-3 text-[#718078]">{h.districtName}</td>
                  <td className="py-3">
                    <span className="rounded-full bg-[#DCEFE3] px-2.5 py-0.5 font-bold text-[#123D2C]">
                      {h.overallScore}/100 ({h.rating})
                    </span>
                  </td>
                  <td className="py-3 font-mono text-[#718078]">
                    {h.scoreBreakdown.pumpAvailability} / {h.scoreBreakdown.energyEfficiency} / {h.scoreBreakdown.distributionEfficiency} / {h.scoreBreakdown.requestFulfilment}
                  </td>
                  <td className="py-3 font-mono">{(h.waterSavedLitres / 1000).toLocaleString()} kL</td>
                  <td className="py-3 font-mono">{h.energySavedKwh.toLocaleString()} kWh</td>
                  <td className="py-3 font-bold text-[#23865A]">₹{h.moneySavedInr.toLocaleString()}</td>
                  <td className="py-3 text-[11px] font-mono uppercase text-[#718078]">
                    {h.savingsClassification}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
