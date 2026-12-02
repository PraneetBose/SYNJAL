'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/features/auth/AuthContext';
import { useDataStore } from '@/features/store/dataStore';
import {
  Waves,
  Users,
  ClipboardList,
  Activity,
  Gauge,
  HeartPulse,
  TrendingDown,
  ArrowUpRight,
  AlertTriangle,
  Play,
  Square,
  ShieldCheck,
  Zap,
  Droplets,
  Calendar,
} from 'lucide-react';

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const {
    schemes,
    farmers,
    requests,
    telemetry,
    pumpHealth,
    audits,
    healthScores,
    togglePumpState,
  } = useDataStore();

  const role = user?.role || 'officer';

  // KPI Calculations
  const pendingRequests = requests.filter((r) => r.status === 'under_review' || r.status === 'submitted');
  const verifiedFarmers = farmers.filter((f) => f.verificationStatus === 'verified');
  const runningPumps = Object.values(telemetry).filter((p) => p.status === 'running');
  const faultPumps = Object.values(telemetry).filter((p) => p.status === 'fault');

  const totalWaterPumpedMl = (
    audits.reduce((acc, a) => acc + a.waterPumpedLitres, 0) / 1000000
  ).toFixed(1);

  const totalEnergyKwh = audits.reduce((acc, a) => acc + a.energyConsumedKwh, 0);
  const avgEnergyIntensity = (
    audits.reduce((acc, a) => acc + a.energyIntensityKwhPer1000L, 0) / (audits.length || 1)
  ).toFixed(3);

  const totalWaterSavedMl = (
    healthScores.reduce((acc, h) => acc + h.waterSavedLitres, 0) / 1000000
  ).toFixed(2);

  const totalMoneySavedInr = healthScores.reduce((acc, h) => acc + h.moneySavedInr, 0);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
                Welcome, {user?.fullName || 'Irrigation Officer'}
              </h1>
              <span className="rounded-full bg-[#DCEFE3] px-2.5 py-0.5 text-xs font-semibold text-[#123D2C] capitalize">
                {role} Console
              </span>
            </div>
            <p className="mt-1 text-xs text-[#718078]">
              {role === 'officer' && 'Supervisory jurisdiction: Sambalpur & Bargarh Lift Irrigation Divisions'}
              {role === 'operator' && 'Active Duty Post: Dhankauda Pump House #1 (Hirakud Lift Unit 1)'}
              {role === 'admin' && 'State Directorate of Lift Irrigation • Government of Odisha'}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className="rounded-xl border border-[#CBDAD0] bg-[#F6F8F4] px-3 py-2 text-center">
              <span className="block font-semibold text-[#17251D]">Rabi 2026-27</span>
              <span className="text-[10px] text-[#718078]">Active Season</span>
            </div>
            <Link
              href="/dashboard/scheduler"
              className="flex items-center gap-1.5 rounded-xl bg-[#123D2C] px-4 py-2.5 font-semibold text-white shadow hover:bg-[#1A533C]"
            >
              <span>Smart Scheduler</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1 */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#718078]">Pending Requests</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
              <ClipboardList className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#17251D]">{pendingRequests.length}</span>
            <span className="text-xs text-[#E7A23B]">Awaiting Officer Approval</span>
          </div>
          <Link
            href="/dashboard/requests"
            className="mt-3 block text-xs font-semibold text-[#23865A] hover:underline"
          >
            Review farmer requests →
          </Link>
        </div>

        {/* KPI 2 */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#718078]">Pumps In Operation</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCEFE3] text-[#23865A]">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#17251D]">{runningPumps.length}</span>
            <span className="text-xs text-[#718078]">of {Object.keys(telemetry).length} Installed</span>
          </div>
          {faultPumps.length > 0 ? (
            <p className="mt-3 text-xs font-semibold text-[#D9534F]">
              ⚠️ {faultPumps.length} pump reported in fault/trip
            </p>
          ) : (
            <p className="mt-3 text-xs text-[#23865A]">All units operating within limits</p>
          )}
        </div>

        {/* KPI 3 */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#718078]">Energy Intensity</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6F1] text-[#123D2C]">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#17251D]">{avgEnergyIntensity}</span>
            <span className="text-xs text-[#718078]">kWh / 1,000 Litres</span>
          </div>
          <p className="mt-3 text-xs text-[#23865A]">Benchmark: 0.28 kWh/kL (Efficient)</p>
        </div>

        {/* KPI 4 */}
        <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#718078]">Verified Scheme Savings</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCEFE3] text-[#23865A]">
              <HeartPulse className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#17251D]">₹{totalMoneySavedInr.toLocaleString()}</span>
            <span className="text-xs text-[#23865A]">Saved this cycle</span>
          </div>
          <p className="mt-3 text-xs text-[#718078]">
            {totalWaterSavedMl} Million Litres conserved vs 2024
          </p>
        </div>
      </div>

      {/* Two Column Layout: Operational Schedules & Live Pumps */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Live Pump Operations (Operator / Officer view) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Pump Telemetry Card */}
          <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#17251D]">Live Pump Telemetry & Edge Feedback</h2>
                <p className="text-xs text-[#718078]">
                  ESP32 Gateway Layer 2 telemetry • Sampling interval 5 seconds
                </p>
              </div>
              <span className="rounded bg-[#EFF4F0] px-2.5 py-1 text-xs font-mono font-medium text-[#123D2C]">
                OLIS-SBP-001 (Hirakud)
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {Object.values(telemetry).map((pump) => {
                const health = pumpHealth[pump.pumpId];
                return (
                  <div
                    key={pump.pumpId}
                    className="flex flex-col gap-4 rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4 transition sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#17251D]">
                          {health?.pumpName || pump.pumpId}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            pump.status === 'running'
                              ? 'bg-[#DCEFE3] text-[#123D2C]'
                              : pump.status === 'fault'
                              ? 'bg-[#FDF2F2] text-[#D9534F]'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {pump.status}
                        </span>
                        <span className="text-xs text-[#718078]">
                          Health: {health?.healthScore ?? 85}/100
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#718078]">
                        <span>
                          Current: <strong className="text-[#17251D]">{pump.currentAmps} A</strong>
                        </span>
                        <span>
                          Voltage: <strong className="text-[#17251D]">{pump.voltageVolts} V</strong>
                        </span>
                        <span>
                          Flow: <strong className="text-[#17251D]">{pump.flowRateLps} L/s</strong>
                        </span>
                        <span>
                          Motor Temp:{' '}
                          <strong
                            className={pump.motorTempCelsius > 70 ? 'text-[#D9534F]' : 'text-[#17251D]'}
                          >
                            {pump.motorTempCelsius}°C
                          </strong>
                        </span>
                      </div>

                      {health?.anomaliesDetected && health.anomaliesDetected.length > 0 && (
                        <p className="mt-2 text-xs font-medium text-[#D9534F]">
                          ⚠️ {health.anomaliesDetected[0]}
                        </p>
                      )}
                    </div>

                    {/* Operator quick manual control */}
                    <div className="flex items-center gap-2">
                      {pump.status === 'running' ? (
                        <button
                          onClick={() => togglePumpState(pump.pumpId, 'idle')}
                          className="flex items-center gap-1.5 rounded-lg border border-[#D9534F] bg-white px-3 py-1.5 text-xs font-semibold text-[#D9534F] hover:bg-[#FDF2F2]"
                        >
                          <Square className="h-3.5 w-3.5 fill-[#D9534F]" />
                          <span>Stop</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => togglePumpState(pump.pumpId, 'running')}
                          disabled={pump.status === 'fault'}
                          className="flex items-center gap-1.5 rounded-lg bg-[#23865A] px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-[#1A533C] disabled:opacity-50"
                        >
                          <Play className="h-3.5 w-3.5 fill-white" />
                          <span>Start</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scheme Health Overview Table */}
          <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#17251D]">Scheme Performance & Audit Standings</h2>
                <p className="text-xs text-[#718078]">
                  Automated Water-Energy Audit and Health Score Rankings
                </p>
              </div>
              <Link
                href="/dashboard/health"
                className="text-xs font-semibold text-[#23865A] hover:underline"
              >
                View full breakdown →
              </Link>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3EAE5] text-[#718078]">
                    <th className="py-2.5 font-semibold">Scheme Name</th>
                    <th className="py-2.5 font-semibold">District</th>
                    <th className="py-2.5 font-semibold">Health Score</th>
                    <th className="py-2.5 font-semibold">Water Saved</th>
                    <th className="py-2.5 font-semibold">Energy Saved</th>
                    <th className="py-2.5 font-semibold">Cost Avoided</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3EAE5]">
                  {healthScores.map((h) => (
                    <tr key={h.schemeId} className="hover:bg-[#F6F8F4]">
                      <td className="py-3 font-medium text-[#17251D]">{h.schemeName}</td>
                      <td className="py-3 text-[#718078]">{h.districtName}</td>
                      <td className="py-3">
                        <span className="rounded-full bg-[#DCEFE3] px-2 py-0.5 font-bold text-[#123D2C]">
                          {h.overallScore}/100
                        </span>
                      </td>
                      <td className="py-3 font-mono">{(h.waterSavedLitres / 1000).toLocaleString()} kL</td>
                      <td className="py-3 font-mono">{h.energySavedKwh.toLocaleString()} kWh</td>
                      <td className="py-3 font-bold text-[#23865A]">₹{h.moneySavedInr.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Pending Approvals & Weather Advisory */}
        <div className="space-y-6">
          {/* Urgent Approvals Widget */}
          <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
              <h3 className="font-bold text-sm text-[#17251D]">Urgent Requests</h3>
              <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#D97706]">
                {pendingRequests.length} Pending
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {pendingRequests.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#718078]">All requests processed.</p>
              ) : (
                pendingRequests.map((req) => (
                  <div key={req.id} className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#17251D]">{req.farmerName}</span>
                      <span className="font-mono text-[11px] font-semibold text-[#123D2C]">
                        {req.farmerId}
                      </span>
                    </div>
                    <p className="mt-1 text-[#718078]">
                      Crop: <strong className="text-[#17251D]">{req.cropName}</strong> • {req.cropStage}
                    </p>
                    <p className="mt-0.5 text-[#718078]">
                      Duration: <strong className="text-[#17251D]">{req.requestedHours} hrs</strong> (Urgency:{' '}
                      <span className="font-semibold uppercase text-[#D9534F]">{req.urgency}</span>)
                    </p>
                    <Link
                      href="/dashboard/requests"
                      className="mt-2.5 flex items-center justify-center rounded-lg bg-[#123D2C] py-1.5 font-semibold text-white hover:bg-[#1A533C]"
                    >
                      Review & Allocate
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Weather Advisory Card */}
          <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
              <h3 className="font-bold text-sm text-[#17251D]">Weather & Irrigation Advisory</h3>
              <span className="text-[10px] text-[#718078]">IMD Adapter</span>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="rounded-xl bg-[#F1F8F4] p-3">
                <p className="font-bold text-[#123D2C]">Recommendation: PROCEED</p>
                <p className="mt-1 text-[#718078]">
                  Dry conditions across Sambalpur & Bargarh for 48 hours. Convective rain expected Dec 3-4 (12 mm). Water panicle initiation crops immediately.
                </p>
              </div>
              <Link
                href="/dashboard/weather"
                className="block text-center text-xs font-semibold text-[#23865A] hover:underline pt-2"
              >
                View 7-day forecast & radar →
              </Link>
            </div>
          </div>

          {/* Quick AI Assistant Card */}
          <div className="rounded-2xl border border-[#DCEFE3] bg-[#F1F8F4] p-5">
            <h3 className="font-bold text-sm text-[#123D2C]">JalSetu Gemini Copilot</h3>
            <p className="mt-1 text-xs text-[#718078]">
              Role-governed AI assistant trained on Odisha lift irrigation schemes and crop calendars.
            </p>
            <Link
              href="/dashboard/copilot"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#123D2C] px-3.5 py-2 text-xs font-semibold text-white shadow hover:bg-[#1A533C]"
            >
              <span>Ask AI Copilot</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
