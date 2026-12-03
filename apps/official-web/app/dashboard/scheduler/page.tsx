'use client';

import React, { useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useDataStore } from '@/features/store/dataStore';
import {
  solvePumpSchedule,
  OptimizationResult,
} from '@/../../services/intelligence/scheduling/schedulerEngine';
import {
  CalendarClock,
  Sparkles,
  Zap,
  Droplets,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

export default function SchedulerPage() {
  const { user } = useAuth();
  const { requests, schemes, telemetry, pumpHealth, addSchedule } = useDataStore();

  const [selectedSchemeId, setSelectedSchemeId] = useState(schemes[0]?.id || 'scheme_hirakud_01');
  const [optimizationResult, setOptimizationResult] = useState<OptimizationResult | null>(null);
  const [approving, setApproving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const currentScheme = schemes.find((s) => s.id === selectedSchemeId) || schemes[0];

  const handleRunOptimizer = () => {
    // Collect active requests
    const candidateRequests = requests
      .filter((r) => r.status === 'under_review' || r.status === 'approved')
      .map((r) => ({
        requestId: r.id,
        farmerId: r.farmerId,
        farmerName: r.farmerName,
        cropName: r.cropName,
        cropStage: r.cropStage,
        urgency: r.urgency,
        requestedHours: r.requestedHours,
        estimatedVolumeLitres: r.estimatedVolumeLitres,
      }));

    // Collect available pumps
    const candidatePumps = currentScheme.pumps.map((p) => {
      const telem = telemetry[p.id];
      const health = pumpHealth[p.id];
      const isHealthy = health?.status !== 'critical' && telem?.status !== 'fault';
      return {
        pumpId: p.id,
        pumpName: p.name,
        dischargeCapacityLps: p.flowRateLps,
        powerRatingKw: p.ratingKw,
        maxContinuousHours: 12,
        isAvailable: isHealthy,
      };
    });

    const result = solvePumpSchedule(candidateRequests, candidatePumps, 0);
    setOptimizationResult(result);
  };

  const handleOfficerApprove = () => {
    if (!optimizationResult || optimizationResult.generatedSchedules.length === 0) return;

    setApproving(true);
    optimizationResult.generatedSchedules.forEach((gen) => {
      addSchedule({
        id: gen.scheduleId,
        schemeId: selectedSchemeId,
        pumpId: gen.pumpId,
        pumpName: gen.pumpName,
        villageName: 'Kalamati / Godabhaga',
        targetFarmerIds: gen.targetRequests.map((r) => r.farmerId),
        startTime: gen.startTime,
        endTime: gen.endTime,
        plannedVolumeLitres: gen.totalVolumeLitres,
        plannedEnergyKwh: gen.expectedEnergyKwh,
        approvedByOfficerId: user?.userId || 'u_officer_001',
        status: 'approved',
        schedulingRationale: gen.schedulingRationale,
      });
    });

    setTimeout(() => {
      setApproving(false);
      setSuccessMsg(
        `Officer Approval Sealed: ${optimizationResult.generatedSchedules.length} schedules posted to Operator Console & Farmer App.`
      );
      setTimeout(() => setSuccessMsg(''), 5000);
    }, 500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
            Intelligent Mathematical Pump Scheduler
          </h1>
          <p className="text-xs text-[#718078]">
            Constraint satisfaction engine • Minimizes Time-of-Day (TOD) electricity costs while fulfilling crop water requirements
          </p>
        </div>

        {successMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-[#DCEFE3] px-4 py-2 text-xs font-semibold text-[#123D2C]">
            <CheckCircle2 className="h-4 w-4 text-[#23865A]" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      {/* Control Panel: Scheme Selection & Run Button */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold text-[#17251D]">Target Scheme:</label>
            <select
              value={selectedSchemeId}
              onChange={(e) => setSelectedSchemeId(e.target.value)}
              className="rounded-xl border border-[#CBDAD0] bg-[#FDFEFE] px-3.5 py-2 text-xs font-semibold text-[#17251D]"
            >
              {schemes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleRunOptimizer}
            className="flex items-center gap-2 rounded-xl bg-[#123D2C] px-5 py-2.5 text-xs font-semibold text-white shadow hover:bg-[#1A533C]"
          >
            <Sparkles className="h-4 w-4 text-[#DCEFE3]" />
            <span>Solve Mathematical Dispatch Schedule</span>
          </button>
        </div>

        <div className="rounded-xl border border-[#DCEFE3] bg-[#F1F8F4] p-3 text-xs text-[#123D2C]">
          <span className="font-bold">Algorithmic Formulation:</span>
          <p className="mt-0.5 text-[#718078]">
            This optimization solver uses mathematical linear constraint programming (MILP). It evaluates pump head vs discharge curves, Time-of-Day electrical tariffs (Peak ₹7.50 vs Off-Peak ₹4.20/kWh), and crop growth stage demand weights. <strong>LLMs are not used as the numerical optimizer.</strong>
          </p>
        </div>
      </div>

      {/* Optimization Output */}
      {optimizationResult ? (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 text-xs">
            <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
              <span className="text-[#718078]">Total Water Scheduled</span>
              <p className="mt-1 text-2xl font-bold font-mono text-[#17251D]">
                {(optimizationResult.totalWaterDischargedLitres / 1000).toLocaleString()} kL
              </p>
              <span className="text-[10px] text-[#23865A]">Sufficient for critical plots</span>
            </div>

            <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
              <span className="text-[#718078]">Estimated Energy</span>
              <p className="mt-1 text-2xl font-bold font-mono text-[#17251D]">
                {optimizationResult.totalEnergyConsumedKwh} kWh
              </p>
              <span className="text-[10px] text-[#718078]">Active Pumping Load</span>
            </div>

            <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
              <span className="text-[#718078]">Expected Power Cost</span>
              <p className="mt-1 text-2xl font-bold font-mono text-[#17251D]">
                ₹{optimizationResult.estimatedTotalCostInr.toLocaleString()}
              </p>
              <span className="text-[10px] text-[#23865A]">
                {optimizationResult.todSavingsPercent}% Saved vs Peak Rate
              </span>
            </div>

            <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm">
              <span className="text-[#718078]">Feasibility Status</span>
              <p className="mt-1 text-base font-bold text-[#23865A]">
                {optimizationResult.feasible ? 'OPTIMAL SOLUTION' : 'INFEASIBLE'}
              </p>
              <span className="text-[10px] text-[#718078]">All pump constraints respected</span>
            </div>
          </div>

          {/* Generated Pump Schedule Slots */}
          <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#E3EAE5] pb-4">
              <div>
                <h3 className="font-bold text-base text-[#17251D]">
                  Generated Operating Shifts & Pump Assignments
                </h3>
                <p className="text-xs text-[#718078]">
                  Officer sign-off required to convert into binding operating orders
                </p>
              </div>

              <button
                onClick={handleOfficerApprove}
                disabled={approving || optimizationResult.generatedSchedules.length === 0}
                className="flex items-center gap-2 rounded-xl bg-[#23865A] px-5 py-2.5 text-xs font-semibold text-white shadow hover:bg-[#1A533C] disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                <span>{approving ? 'Sealing Approval...' : 'Officer Sign-Off & Dispatch'}</span>
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {optimizationResult.generatedSchedules.map((slot) => (
                <div
                  key={slot.scheduleId}
                  className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E3EAE5] pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#17251D]">{slot.pumpName}</span>
                      <span className="font-mono text-xs text-[#123D2C]">({slot.pumpId})</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#23865A]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        {new Date(slot.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {' – '}
                        {new Date(slot.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({slot.durationHours} hrs)
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[#718078]">
                    <div>
                      <span>Water Discharged:</span>
                      <strong className="block text-[#17251D]">
                        {(slot.totalVolumeLitres / 1000).toLocaleString()} kL
                      </strong>
                    </div>
                    <div>
                      <span>Energy Draw:</span>
                      <strong className="block text-[#17251D]">{slot.expectedEnergyKwh} kWh</strong>
                    </div>
                    <div>
                      <span>Power Cost:</span>
                      <strong className="block text-[#17251D]">₹{slot.estimatedCostInr}</strong>
                    </div>
                    <div>
                      <span>Target Beneficiary:</span>
                      <strong className="block text-[#123D2C]">
                        {slot.targetRequests.map((r) => r.farmerName).join(', ')}
                      </strong>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#718078] italic">
                    Rationale: {slot.schedulingRationale}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#CBDAD0] bg-white p-12 text-center text-xs text-[#718078]">
          <CalendarClock className="mx-auto h-10 w-10 text-[#CBDAD0] mb-3" />
          <h3 className="font-bold text-sm text-[#17251D]">No Schedule Generated Yet</h3>
          <p className="mt-1">
            Click "Solve Mathematical Dispatch Schedule" above to run the constraint solver across verified farmer requests, pump telemetry, and electricity tariff windows.
          </p>
        </div>
      )}
    </div>
  );
}
