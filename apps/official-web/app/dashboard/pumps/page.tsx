'use client';

import React, { useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { useDataStore } from '@/features/store/dataStore';
import {
  Activity,
  Zap,
  Gauge,
  Thermometer,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Play,
  Square,
  ShieldAlert,
} from 'lucide-react';

export default function PumpsPage() {
  const { user } = useAuth();
  const { telemetry, pumpHealth, togglePumpState, reportPumpFault } = useDataStore();

  const [selectedPumpId, setSelectedPumpId] = useState('pmp_hrk_01');
  const [faultModalOpen, setFaultModalOpen] = useState(false);
  const [faultReason, setFaultReason] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const currentTelem = telemetry[selectedPumpId] || Object.values(telemetry)[0];
  const currentHealth = pumpHealth[selectedPumpId];

  const handleFaultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faultReason.trim()) return;

    reportPumpFault(selectedPumpId, faultReason, user?.fullName || 'Operator');
    setFaultModalOpen(false);
    setFaultReason('');
    setActionSuccess(`Fault reported for ${selectedPumpId}. Unit status updated.`);
    setTimeout(() => setActionSuccess(''), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
            Pump Telemetry & Asset Health
          </h1>
          <p className="text-xs text-[#718078]">
            Layer 2 Edge telemetry • Phase 1 Rule-based anomaly engine & vibration diagnostics
          </p>
        </div>

        {actionSuccess && (
          <div className="flex items-center gap-2 rounded-xl bg-[#DCEFE3] px-4 py-2 text-xs font-semibold text-[#123D2C]">
            <CheckCircle2 className="h-4 w-4 text-[#23865A]" />
            <span>{actionSuccess}</span>
          </div>
        )}
      </div>

      {/* Pump Selector Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Object.values(telemetry).map((p) => {
          const h = pumpHealth[p.pumpId];
          const isSelected = p.pumpId === selectedPumpId;
          return (
            <div
              key={p.pumpId}
              onClick={() => setSelectedPumpId(p.pumpId)}
              className={`cursor-pointer rounded-2xl border p-5 transition ${
                isSelected
                  ? 'border-[#23865A] bg-[#F1F8F4] shadow-md'
                  : 'border-[#E3EAE5] bg-white hover:border-[#CBDAD0]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-sm text-[#17251D]">{h?.pumpName || p.pumpId}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    p.status === 'running'
                      ? 'bg-[#DCEFE3] text-[#123D2C]'
                      : p.status === 'fault'
                      ? 'bg-[#FDF2F2] text-[#D9534F]'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {p.status}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#17251D]">
                  {h?.healthScore ?? 80}/100
                </span>
                <span className="text-xs text-[#718078]">Health Index</span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#E3EAE5] pt-3 text-[11px] text-[#718078]">
                <div>
                  <span>Amps:</span>
                  <p className="font-bold text-[#17251D]">{p.currentAmps} A</p>
                </div>
                <div>
                  <span>Flow:</span>
                  <p className="font-bold text-[#17251D]">{p.flowRateLps} L/s</p>
                </div>
                <div>
                  <span>Temp:</span>
                  <p className={p.motorTempCelsius > 70 ? 'font-bold text-[#D9534F]' : 'font-bold text-[#17251D]'}>
                    {p.motorTempCelsius}°C
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Selected Pump Deep Telemetry Dashboard */}
      {currentTelem && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Real-time Telemetry Panel */}
          <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-6 lg:col-span-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#E3EAE5] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#17251D]">
                  {currentHealth?.pumpName || currentTelem.pumpId} Live Sensor Channels
                </h2>
                <p className="text-xs text-[#718078]">
                  Sampling timestamp: {new Date(currentTelem.timestamp).toLocaleTimeString()} • ESP32 Node 01
                </p>
              </div>

              <div className="flex items-center gap-2">
                {currentTelem.status === 'running' ? (
                  <button
                    onClick={() => togglePumpState(currentTelem.pumpId, 'idle')}
                    className="flex items-center gap-1.5 rounded-xl border border-[#D9534F] px-4 py-2 text-xs font-semibold text-[#D9534F] hover:bg-[#FDF2F2]"
                  >
                    <Square className="h-4 w-4 fill-[#D9534F]" />
                    <span>Stop Pump</span>
                  </button>
                ) : (
                  <button
                    onClick={() => togglePumpState(currentTelem.pumpId, 'running')}
                    disabled={currentTelem.status === 'fault'}
                    className="flex items-center gap-1.5 rounded-xl bg-[#23865A] px-4 py-2 text-xs font-semibold text-white shadow hover:bg-[#1A533C] disabled:opacity-50"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>Start Pump</span>
                  </button>
                )}

                <button
                  onClick={() => setFaultModalOpen(true)}
                  className="rounded-xl border border-[#CBDAD0] px-3.5 py-2 text-xs font-semibold text-[#718078] hover:bg-gray-50"
                >
                  Log Fault
                </button>
              </div>
            </div>

            {/* Live Sensor Metrics Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
                <span className="text-[#718078]">Phase Current (R-Y-B)</span>
                <p className="mt-1 text-xl font-bold font-mono text-[#17251D]">{currentTelem.currentAmps} A</p>
                <span className="text-[10px] text-[#718078]">CT Sensor calibrated ±1%</span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
                <span className="text-[#718078]">Line Voltage</span>
                <p className="mt-1 text-xl font-bold font-mono text-[#17251D]">{currentTelem.voltageVolts} V</p>
                <span className="text-[10px] text-[#718078]">Three-phase AC 415V standard</span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
                <span className="text-[#718078]">Active Power</span>
                <p className="mt-1 text-xl font-bold font-mono text-[#17251D]">{currentTelem.powerKw} kW</p>
                <span className="text-[10px] text-[#718078]">PF: {currentTelem.powerFactor || '0.88'}</span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
                <span className="text-[#718078]">Discharge Flow Rate</span>
                <p className="mt-1 text-xl font-bold font-mono text-[#23865A]">{currentTelem.flowRateLps} L/s</p>
                <span className="text-[10px] text-[#718078]">Ultrasonic Flow Sensor</span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
                <span className="text-[#718078]">Delivery Pressure</span>
                <p className="mt-1 text-xl font-bold font-mono text-[#17251D]">{currentTelem.deliveryPressureBar} Bar</p>
                <span className="text-[10px] text-[#718078]">4-20mA Pressure Transducer</span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4">
                <span className="text-[#718078]">Motor Core Temp</span>
                <p
                  className={`mt-1 text-xl font-bold font-mono ${
                    currentTelem.motorTempCelsius > 70 ? 'text-[#D9534F]' : 'text-[#17251D]'
                  }`}
                >
                  {currentTelem.motorTempCelsius}°C
                </p>
                <span className="text-[10px] text-[#718078]">PT100 RTD sensor</span>
              </div>
            </div>

            {/* Vibration Sensor & Cumulative Energy */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-[#E3EAE5] bg-[#F6F8F4] p-4 space-y-1">
                <span className="font-bold text-[#17251D]">Vibration Analysis (Tri-axial):</span>
                <p className="text-base font-bold font-mono text-[#17251D]">
                  {currentTelem.vibrationMmPerSec} mm/s RMS
                </p>
                <span className="text-[11px] text-[#718078]">
                  ISO 10816-3 Standard Limit: 4.5 mm/s (Class II Medium Motors)
                </span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#F6F8F4] p-4 space-y-1">
                <span className="font-bold text-[#17251D]">Cumulative Service History:</span>
                <p className="text-base font-bold font-mono text-[#17251D]">
                  {currentTelem.cumulativeHours.toLocaleString()} hrs (
                  {currentTelem.cumulativeEnergyKwh.toLocaleString()} kWh)
                </p>
                <span className="text-[11px] text-[#718078]">
                  Last Overhaul: {currentHealth?.lastMaintenanceDate || '2026-10-14'}
                </span>
              </div>
            </div>
          </div>

          {/* Health Diagnostics & Failure Prediction Panel */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
                <h3 className="font-bold text-sm text-[#17251D]">Phase 1 & 2 Health Engine</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    currentHealth?.status === 'healthy'
                      ? 'bg-[#DCEFE3] text-[#123D2C]'
                      : 'bg-[#FDF2F2] text-[#D9534F]'
                  }`}
                >
                  {currentHealth?.status || 'Active'}
                </span>
              </div>

              <div>
                <span className="text-[#718078]">Transparent Diagnostic Explanation:</span>
                <p className="mt-1 font-medium text-[#17251D] leading-relaxed">
                  {currentHealth?.explanation || 'All operational signals within baseline tolerance.'}
                </p>
              </div>

              {currentHealth?.anomaliesDetected && currentHealth.anomaliesDetected.length > 0 && (
                <div className="space-y-2 border-t border-[#E3EAE5] pt-3">
                  <span className="font-bold text-[#D9534F]">Detected Irregularities:</span>
                  <ul className="space-y-1 text-[11px] text-[#718078]">
                    {currentHealth.anomaliesDetected.map((ano, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-[#D9534F]">
                        <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
                        <span>{ano}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-[#E3EAE5] pt-3 space-y-1.5 text-[#718078]">
                <div className="flex justify-between">
                  <span>Last Service:</span>
                  <strong className="text-[#17251D]">{currentHealth?.lastMaintenanceDate}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Next Scheduled:</span>
                  <strong className="text-[#17251D]">{currentHealth?.nextScheduledMaintenance}</strong>
                </div>
              </div>

              <div className="rounded-xl bg-[#F6F8F4] p-3 text-[11px] text-[#718078]">
                <span className="font-bold text-[#17251D]">Scientific AI Disclosure:</span>
                <p className="mt-0.5">
                  Remaining Useful Life (RUL) regression requires multi-season failure telemetry. Current alerts use transparent engineering threshold rules rather than unvalidated black-box predictions.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fault Logging Modal */}
      {faultModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
              <h3 className="font-bold text-base text-[#17251D]">Log Pump Trip / Mechanical Fault</h3>
              <span className="font-mono text-xs font-bold text-[#D9534F]">{selectedPumpId}</span>
            </div>

            <form onSubmit={handleFaultSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#17251D] mb-1">
                  Observed Problem / Trip Relay Code
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Earth leakage trip on starter panel 2. Excessive rattling in bearing housing."
                  value={faultReason}
                  onChange={(e) => setFaultReason(e.target.value)}
                  className="w-full rounded-lg border border-[#CBDAD0] p-2.5 text-xs text-[#17251D]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFaultModalOpen(false)}
                  className="rounded-xl border border-[#CBDAD0] px-4 py-2 font-semibold text-[#17251D] hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#D9534F] px-5 py-2 font-semibold text-white shadow hover:bg-[#B91C1C]"
                >
                  Record Fault & Alert Officer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
