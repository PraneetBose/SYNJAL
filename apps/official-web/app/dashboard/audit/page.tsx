'use client';

import React, { useState } from 'react';
import { useDataStore } from '@/features/store/dataStore';
import {
  Gauge,
  Zap,
  Droplets,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  FileSpreadsheet,
  Info,
  Calendar,
  Layers,
} from 'lucide-react';

export default function AuditPage() {
  const { audits } = useDataStore();
  const [selectedAuditId, setSelectedAuditId] = useState(audits[0]?.id || 'audit_hrk_2026_11');

  const selectedAudit = audits.find((a) => a.id === selectedAuditId) || audits[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
            Water & Energy Audit Module
          </h1>
          <p className="text-xs text-[#718078]">
            Standardized water-energy balance • Primary Metric: Specific Energy Consumption (kWh per 1,000 Litres)
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 rounded-xl border border-[#CBDAD0] bg-white px-4 py-2 text-xs font-semibold text-[#17251D] shadow-sm hover:bg-gray-50"
        >
          <FileSpreadsheet className="h-4 w-4 text-[#23865A]" />
          <span>Export Audit Dossier (PDF/CSV)</span>
        </button>
      </div>

      {/* Primary Specific Energy Consumption Banner */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {/* Main Metric */}
          <div className="rounded-xl border border-[#DCEFE3] bg-[#F1F8F4] p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#123D2C]">
              Primary Energy Metric
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono text-[#123D2C]">
                {selectedAudit.energyIntensityKwhPer1000L}
              </span>
              <span className="text-sm font-semibold text-[#23865A]">kWh / 1,000 Litres</span>
            </div>
            <p className="mt-2 text-xs text-[#718078]">
              Measured at intake manifold. Calculated as:{' '}
              <span className="font-mono text-[#123D2C]">(Total kWh ÷ Total Litres) × 1,000</span>
            </p>
          </div>

          {/* Delivered Water Intensity */}
          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#718078]">
              Delivered-Water Energy Intensity
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono text-[#17251D]">
                {selectedAudit.deliveredEnergyIntensityKwhPer1000L}
              </span>
              <span className="text-sm font-semibold text-[#718078]">kWh / 1,000 Litres</span>
            </div>
            <p className="mt-2 text-xs text-[#718078]">
              At tail-end farmer outlet. Reflects both pump efficiency and conveyance loss.
            </p>
          </div>

          {/* Conveyance Loss % */}
          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#718078]">
              Distribution Conveyance Loss
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono text-[#D9534F]">
                {selectedAudit.lossPercentage}%
              </span>
              <span className="text-xs text-[#718078]">Unaccounted water</span>
            </div>
            <p className="mt-2 text-xs text-[#718078]">
              Volume discrepancy: {(selectedAudit.unaccountedWaterLitres / 1000).toLocaleString()} kL between intake and delivery.
            </p>
          </div>
        </div>
      </div>

      {/* Audit Data Balance Table & Scientific Disclosures */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#E3EAE5] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#17251D]">
              Comprehensive Scheme Water-Energy Balance — {selectedAudit.schemeName}
            </h2>
            <p className="text-xs text-[#718078]">
              Audit Period: {selectedAudit.periodStart} to {selectedAudit.periodEnd} • Classification:{' '}
              <strong className="uppercase text-[#23865A]">{selectedAudit.auditClassification}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#DCEFE3] px-3 py-1 text-xs font-bold text-[#123D2C]">
              Trend: {selectedAudit.historicalTrend.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Balance Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
            <span className="text-[#718078]">Water Pumped (Intake)</span>
            <p className="mt-1 text-lg font-bold font-mono text-[#17251D]">
              {(selectedAudit.waterPumpedLitres / 1000000).toFixed(2)} ML
            </p>
            <span className="text-[10px] text-[#23865A]">Intake Ultrasonic Meter</span>
          </div>

          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
            <span className="text-[#718078]">Water Delivered (Tail-end)</span>
            <p className="mt-1 text-lg font-bold font-mono text-[#17251D]">
              {(selectedAudit.waterDeliveredLitres / 1000000).toFixed(2)} ML
            </p>
            <span className="text-[10px] text-[#718078]">Tail-reach Parshall Flume</span>
          </div>

          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
            <span className="text-[#718078]">Total Electricity Consumed</span>
            <p className="mt-1 text-lg font-bold font-mono text-[#17251D]">
              {selectedAudit.energyConsumedKwh.toLocaleString()} kWh
            </p>
            <span className="text-[10px] text-[#718078]">DISCOM Tri-vector Meter</span>
          </div>

          <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
            <span className="text-[#718078]">Net Energy Tariff Incurred</span>
            <p className="mt-1 text-lg font-bold font-mono text-[#17251D]">
              ₹{selectedAudit.electricityCostInr.toLocaleString()}
            </p>
            <span className="text-[10px] text-[#718078]">Effective rate: ₹7.00/kWh</span>
          </div>
        </div>

        {/* Scientific Engineering Guardrail */}
        <div className="rounded-xl border border-[#CBDAD0] bg-[#EFF6F1] p-4 text-xs text-[#17251D] space-y-2">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#23865A]" />
            <div>
              <span className="font-bold text-[#123D2C]">
                Engineering Diagnostic Protocol & Caveats:
              </span>
              <p className="mt-1 text-[#718078] leading-relaxed">
                A rising energy intensity ratio (kWh / 1,000L) is an omnibus operational indicator that may signify pump impeller wear, mechanical friction, suction line cavitation, rising delivery head, downstream hydraulic resistance, or instrumentation drift. <strong>No single failure mode is autonomously diagnosed without field inspection.</strong>
              </p>
              <p className="mt-1 text-[#718078] leading-relaxed">
                Similarly, water volume discrepancy reflects pipeline storage filling, evaporation, measurement tolerances, and canal seepage. <strong>Flow differences are never attributed to unconfirmed illegal tapping or theft without physical verification.</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Scheme Audit Comparison Table */}
        <div className="space-y-3">
          <h3 className="font-bold text-sm text-[#17251D]">Historical & Cross-Scheme Audit Benchmark</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3EAE5] text-[#718078]">
                  <th className="py-2.5 font-semibold">Scheme</th>
                  <th className="py-2.5 font-semibold">Intake (ML)</th>
                  <th className="py-2.5 font-semibold">Delivered (ML)</th>
                  <th className="py-2.5 font-semibold">Loss %</th>
                  <th className="py-2.5 font-semibold">kWh / 1,000L</th>
                  <th className="py-2.5 font-semibold">Trend</th>
                  <th className="py-2.5 font-semibold">Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAE5]">
                {audits.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F6F8F4]">
                    <td className="py-3 font-medium text-[#17251D]">{a.schemeName}</td>
                    <td className="py-3 font-mono">{(a.waterPumpedLitres / 1000000).toFixed(2)}</td>
                    <td className="py-3 font-mono">{(a.waterDeliveredLitres / 1000000).toFixed(2)}</td>
                    <td className="py-3 font-mono font-bold text-[#D9534F]">{a.lossPercentage}%</td>
                    <td className="py-3 font-mono font-bold text-[#123D2C]">
                      {a.energyIntensityKwhPer1000L}
                    </td>
                    <td className="py-3">
                      <span className="rounded bg-[#DCEFE3] px-2 py-0.5 text-[10px] font-bold uppercase text-[#123D2C]">
                        {a.historicalTrend}
                      </span>
                    </td>
                    <td className="py-3 text-[11px] font-mono uppercase text-[#718078]">
                      {a.auditClassification}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
