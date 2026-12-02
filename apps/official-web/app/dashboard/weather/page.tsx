'use client';

import React, { useState } from 'react';
import { useDataStore } from '@/features/store/dataStore';
import {
  CloudSun,
  ShieldAlert,
  Wind,
  Droplets,
  Thermometer,
  Compass,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react';

export default function WeatherPage() {
  const { weather, cycloneAlert, updateCycloneStatus } = useDataStore();
  const [activeChecklist, setActiveChecklist] = useState<Record<number, boolean>>({});

  const toggleCheck = (idx: number) => {
    setActiveChecklist((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
            Weather Intelligence & Cyclone Mode
          </h1>
          <p className="text-xs text-[#718078]">
            India Meteorological Department (IMD) Adapter • Agro-climatic weather modeling & storm safety protocols
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#EFF4F0] px-3 py-1 text-xs font-semibold text-[#123D2C]">
            Data Source: {weather.provider}
          </span>
          <span className="text-xs text-[#718078]">
            Updated: {new Date(weather.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Odisha Cyclone & Heavy Rainfall Mode Section */}
      <div className="rounded-2xl border-2 border-[#E7A23B] bg-[#FFFBEB] p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#FDE68A] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D97706] text-white shadow">
              <ShieldAlert className="h-6 w-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#D97706] px-2 py-0.5 text-xs font-bold uppercase text-white">
                  {cycloneAlert.alertLevel} ALERT
                </span>
                <span className="text-xs font-semibold text-[#92400E]">
                  Odisha Cyclone & Heavy Rainfall Protocol Active
                </span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-[#78350F]">{cycloneAlert.title}</h2>
              <p className="text-xs font-odia text-[#92400E]">{cycloneAlert.odiaTitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cycloneAlert.status === 'active' ? (
              <button
                onClick={() => updateCycloneStatus('resolved')}
                className="rounded-xl border border-[#D97706] bg-white px-4 py-2 text-xs font-semibold text-[#D97706] hover:bg-orange-50"
              >
                Mark Alert Resolved
              </button>
            ) : (
              <button
                onClick={() => updateCycloneStatus('active')}
                className="rounded-xl bg-[#D97706] px-4 py-2 text-xs font-semibold text-white shadow hover:bg-[#B45309]"
              >
                Re-activate Cyclone Alert
              </button>
            )}
          </div>
        </div>

        {/* Cyclone Metrics & Emergency Checklist */}
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3 text-xs">
          {/* Affected schemes & wind */}
          <div className="space-y-3">
            <div className="rounded-xl bg-white p-4 border border-[#FDE68A]">
              <span className="font-bold text-[#78350F]">Alert Forecast Summary:</span>
              <div className="mt-2 space-y-1.5 text-[#92400E]">
                <div className="flex justify-between">
                  <span>Gusting Wind Speed:</span>
                  <strong className="font-mono">{cycloneAlert.expectedWindSpeedKmh} km/h</strong>
                </div>
                <div className="flex justify-between">
                  <span>Expected Rainfall:</span>
                  <strong className="font-mono">{cycloneAlert.expectedRainfallMm} mm</strong>
                </div>
                <div className="flex justify-between">
                  <span>Affected Districts:</span>
                  <strong className="capitalize">{cycloneAlert.affectedDistricts.join(', ')}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Affected Lift Schemes:</span>
                  <strong className="text-[#123D2C]">{cycloneAlert.affectedSchemes.join(', ')}</strong>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white p-4 border border-[#FDE68A] text-[#78350F]">
              <span className="font-bold">Hardware Safety Enforcement:</span>
              <p className="mt-1 text-[11px] text-[#92400E]">
                Weather alerts inform operators and officers. <strong>Software alerts never autonomously actuate or trip physical high-voltage contactors.</strong> Equipment isolation remains governed by Layer 3 hardwired electrical interlocks and authorized manual operators.
              </p>
            </div>
          </div>

          {/* Electrical & Pump House Checklist */}
          <div className="rounded-xl bg-white p-4 border border-[#FDE68A] lg:col-span-2 space-y-3">
            <h3 className="font-bold text-sm text-[#78350F]">
              Operator Electrical & Infrastructure Preparedness Checklist
            </h3>
            <div className="space-y-2">
              {cycloneAlert.safetyChecklist.map((item, idx) => {
                const checked = !!activeChecklist[idx];
                return (
                  <div
                    key={idx}
                    onClick={() => toggleCheck(idx)}
                    className={`flex items-start gap-3 rounded-lg border p-2.5 cursor-pointer transition ${
                      checked
                        ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                        : 'border-[#FDE68A] hover:bg-amber-50 text-[#78350F]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-4 w-4 items-center justify-center rounded border ${
                        checked ? 'border-[#059669] bg-[#059669] text-white' : 'border-[#D97706]'
                      }`}
                    >
                      {checked && <CheckCircle2 className="h-3 w-3" />}
                    </div>
                    <span className="text-xs">{item}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Day Location-Specific Forecast Table */}
      <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
          <div>
            <h3 className="font-bold text-base text-[#17251D]">
              7-Day Agro-Meteorological Forecast — {weather.districtName} Basin
            </h3>
            <p className="text-xs text-[#718078]">
              Coordinates: Lat {weather.coordinates.latitude}, Long {weather.coordinates.longitude}
            </p>
          </div>
          <span className="rounded-full bg-[#DCEFE3] px-3 py-1 text-xs font-bold text-[#123D2C]">
            Model: ECMWF / IMD Multi-Ensemble
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {weather.forecast.map((day) => (
            <div
              key={day.date}
              className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4 text-xs space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-2">
                <span className="font-bold text-[#17251D]">
                  {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </span>
                <span className="font-semibold text-[#3979A8]">{day.weatherCondition}</span>
              </div>

              <div className="space-y-1.5 text-[#718078]">
                <div className="flex justify-between">
                  <span>Temperature:</span>
                  <strong className="text-[#17251D]">{day.minTempC}°C – {day.maxTempC}°C</strong>
                </div>
                <div className="flex justify-between">
                  <span>Humidity:</span>
                  <strong className="text-[#17251D]">{day.humidityPercent}%</strong>
                </div>
                <div className="flex justify-between">
                  <span>Rainfall:</span>
                  <strong className={day.rainfallMm > 0 ? 'text-[#3979A8]' : 'text-[#17251D]'}>
                    {day.rainfallMm} mm ({day.precipitationProbability}% prob)
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Wind Speed:</span>
                  <strong className="text-[#17251D]">{day.windSpeedKmh} km/h</strong>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Weather-Aware Irrigation Recommendation Box */}
        <div className="rounded-xl border border-[#CBDAD0] bg-[#EFF6F1] p-4 text-xs space-y-1">
          <span className="font-bold text-[#123D2C]">
            Automated Irrigation Recommendation Engine:
          </span>
          <p className="text-[#17251D]">{weather.irrigationAdvisory.rationale}</p>
          <span className="block text-[11px] text-[#718078] pt-1">
            Expected Rainfall Window: {weather.irrigationAdvisory.expectedRainfallWindow} (Confidence: {weather.irrigationAdvisory.confidence.toUpperCase()})
          </span>
        </div>
      </div>
    </div>
  );
}
