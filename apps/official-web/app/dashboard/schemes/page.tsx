'use client';

import React, { useState } from 'react';
import { useDataStore } from '@/features/store/dataStore';
import {
  Waves,
  MapPin,
  Activity,
  Zap,
  Gauge,
  Play,
  Square,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export default function SchemesPage() {
  const { schemes, telemetry, healthScores, togglePumpState } = useDataStore();
  const [selectedSchemeId, setSelectedSchemeId] = useState(schemes[0]?.id || 'scheme_hirakud_01');

  const selectedScheme = schemes.find((s) => s.id === selectedSchemeId) || schemes[0];
  const schemeHealth = healthScores.find((h) => h.schemeId === selectedSchemeId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">Lift Irrigation Schemes</h1>
          <p className="text-xs text-[#718078]">
            Supervisory registry of Odisha state-owned lift irrigation installations and intake works
          </p>
        </div>
      </div>

      {/* Scheme Selector Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {schemes.map((scheme) => {
          const isSelected = scheme.id === selectedSchemeId;
          const score = healthScores.find((h) => h.schemeId === scheme.id);
          return (
            <div
              key={scheme.id}
              onClick={() => setSelectedSchemeId(scheme.id)}
              className={`cursor-pointer rounded-2xl border p-5 transition ${
                isSelected
                  ? 'border-[#23865A] bg-[#F1F8F4] shadow-md'
                  : 'border-[#E3EAE5] bg-white hover:border-[#CBDAD0]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#123D2C]">{scheme.code}</span>
                <span className="rounded-full bg-[#DCEFE3] px-2 py-0.5 text-[10px] font-bold text-[#123D2C]">
                  Score: {score?.overallScore ?? 80}/100
                </span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-[#17251D] line-clamp-1">{scheme.name}</h3>
              <p className="mt-1 text-xs text-[#718078] line-clamp-1">
                Source: {scheme.sourceRiverCanal}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-[#E3EAE5] pt-3 text-xs text-[#718078]">
                <span>{scheme.commandAreaHectares} Ha Command</span>
                <span className="font-semibold text-[#123D2C]">{scheme.dischargeCapacityLps} L/s</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Scheme Profile & Active Assets */}
      {selectedScheme && (
        <div className="space-y-6">
          {/* Main Info Card */}
          <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#E3EAE5] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[#17251D]">{selectedScheme.name}</h2>
                  <span className="font-mono text-xs font-bold text-[#23865A]">{selectedScheme.code}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#718078] mt-1">
                  <MapPin className="h-3.5 w-3.5 text-[#23865A]" />
                  <span>
                    Block: {selectedScheme.blockId.toUpperCase()} • District: {selectedScheme.districtId.toUpperCase()} • Source: {selectedScheme.sourceRiverCanal}
                  </span>
                </div>
              </div>

              {schemeHealth && (
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#DCEFE3] px-3.5 py-2 text-right">
                    <span className="block text-[10px] text-[#718078] uppercase font-bold">Health Score</span>
                    <span className="text-lg font-bold text-[#123D2C]">{schemeHealth.overallScore}/100</span>
                  </div>
                </div>
              )}
            </div>

            {/* Scheme Technical Specifications Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-xs">
              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3">
                <span className="text-[#718078]">Installed Electrical Capacity</span>
                <p className="mt-1 text-base font-bold text-[#17251D]">{selectedScheme.installedCapacityKw} kW</p>
                <span className="text-[10px] text-[#718078]">Transformer Yard Verified</span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3">
                <span className="text-[#718078]">Total Discharge Capacity</span>
                <p className="mt-1 text-base font-bold text-[#17251D]">{selectedScheme.dischargeCapacityLps} L/s</p>
                <span className="text-[10px] text-[#718078]">Combined Header Pipeline</span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3">
                <span className="text-[#718078]">Ayacut / Command Area</span>
                <p className="mt-1 text-base font-bold text-[#17251D]">{selectedScheme.commandAreaHectares} Hectares</p>
                <span className="text-[10px] text-[#718078]">Culturable Commanded Area</span>
              </div>

              <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-3">
                <span className="text-[#718078]">Installed Pump Sets</span>
                <p className="mt-1 text-base font-bold text-[#17251D]">{selectedScheme.totalPumps} Units</p>
                <span className="text-[10px] text-[#23865A]">Duty + Standby Configured</span>
              </div>
            </div>
          </div>

          {/* Installed Pump Sets & Live Status */}
          <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-[#17251D]">Installed Pump Sets & Telemetry Feed</h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {selectedScheme.pumps.map((pump) => {
                const telem = telemetry[pump.id] || {
                  pumpId: pump.id,
                  status: 'idle',
                  currentAmps: 0,
                  voltageVolts: 415,
                  powerKw: 0,
                  flowRateLps: 0,
                  deliveryPressureBar: 0,
                  motorTempCelsius: 32,
                  vibrationMmPerSec: 0.2,
                };

                return (
                  <div
                    key={pump.id}
                    className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4 text-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#17251D]">{pump.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          telem.status === 'running'
                            ? 'bg-[#DCEFE3] text-[#123D2C]'
                            : telem.status === 'fault'
                            ? 'bg-[#FDF2F2] text-[#D9534F]'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {telem.status}
                      </span>
                    </div>

                    <div className="space-y-1 text-[#718078]">
                      <div className="flex justify-between">
                        <span>Motor Rating:</span>
                        <strong className="text-[#17251D]">{pump.ratingKw} kW</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Discharge / Head:</span>
                        <strong className="text-[#17251D]">{pump.flowRateLps} L/s @ {pump.headMeters}m</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Current Draw:</span>
                        <strong className="text-[#17251D]">{telem.currentAmps} A</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Winding Temp:</span>
                        <strong className={telem.motorTempCelsius > 70 ? 'text-[#D9534F]' : 'text-[#17251D]'}>
                          {telem.motorTempCelsius}°C
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Delivery Pressure:</span>
                        <strong className="text-[#17251D]">{telem.deliveryPressureBar} Bar</strong>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#E3EAE5] flex justify-end">
                      {telem.status === 'running' ? (
                        <button
                          onClick={() => togglePumpState(pump.id, 'idle')}
                          className="flex items-center gap-1 rounded-lg border border-[#D9534F] px-3 py-1 font-semibold text-[#D9534F] hover:bg-[#FDF2F2]"
                        >
                          <Square className="h-3 w-3 fill-[#D9534F]" />
                          <span>Stop</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => togglePumpState(pump.id, 'running')}
                          disabled={telem.status === 'fault'}
                          className="flex items-center gap-1 rounded-lg bg-[#23865A] px-3 py-1 font-semibold text-white shadow hover:bg-[#1A533C] disabled:opacity-50"
                        >
                          <Play className="h-3 w-3 fill-white" />
                          <span>Start Unit</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
