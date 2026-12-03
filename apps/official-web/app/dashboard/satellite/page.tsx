'use client';

import React, { useState } from 'react';
import { useDataStore } from '@/features/store/dataStore';
import {
  Satellite,
  Layers,
  Calendar,
  Cloud,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Info,
  MapPin,
  ExternalLink,
} from 'lucide-react';

export default function SatellitePage() {
  const { satelliteObs, farms, farmers, crops } = useDataStore();
  const [selectedObsId, setSelectedObsId] = useState(satelliteObs[0]?.id || 'sat_obs_001');

  const selectedObs = satelliteObs.find((s) => s.id === selectedObsId) || satelliteObs[0];
  const associatedFarm = farms.find((f) => f.id === selectedObs?.farmId);
  const associatedFarmer = farmers.find((f) => f.farmerId === associatedFarm?.farmerId);
  const associatedCrop = crops.find((c) => c.farmId === associatedFarm?.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
            Satellite-Assisted Crop Intelligence
          </h1>
          <p className="text-xs text-[#718078]">
            Sentinel-2 Multispectral Observation • Surface vegetation canopy & moisture indices
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-[#DCEFE3] px-3 py-1 text-xs font-semibold text-[#123D2C]">
            <Satellite className="h-3.5 w-3.5 text-[#23865A]" />
            <span>Sentinel-2 L2A (10m Resolution)</span>
          </span>
        </div>
      </div>

      {/* Mandatory Scientific Safeguard Notice */}
      <div className="rounded-2xl border border-[#CBDAD0] bg-[#EFF6F1] p-4 text-xs text-[#17251D]">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#23865A]" />
          <div>
            <span className="font-bold text-[#123D2C]">Scientific Distinction & Data Quality Protocol:</span>
            <p className="mt-0.5 text-[#718078]">
              Multispectral optical imagery measures top-of-canopy reflectance. Vegetation indices (NDVI, NDWI, EVI) serve as continuous proxies for crop vigor and surface wetness across extensive command areas without requiring physical soil sensors in every plot. <strong>Satellite observations do not measure root-zone soil moisture directly.</strong> Physical in-situ sensors are placed strategically for local calibration and validation.
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Observation List & Deep Dossier */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Recent Passes */}
        <div className="space-y-4">
          <h2 className="font-bold text-sm text-[#17251D]">Valid Satellite Passes (Cloud-Masked)</h2>

          {satelliteObs.map((obs) => {
            const isSelected = obs.id === selectedObsId;
            const farm = farms.find((f) => f.id === obs.farmId);
            return (
              <div
                key={obs.id}
                onClick={() => setSelectedObsId(obs.id)}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  isSelected
                    ? 'border-[#23865A] bg-[#F1F8F4] shadow-md'
                    : 'border-[#E3EAE5] bg-white hover:border-[#CBDAD0]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#123D2C]">{obs.satellite}</span>
                  <span className="text-[#718078]">
                    {new Date(obs.observationDate).toLocaleDateString()}
                  </span>
                </div>
                <h4 className="mt-1 font-bold text-sm text-[#17251D]">{farm?.name || obs.farmId}</h4>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-[#718078]">
                    NDVI: <strong className="text-[#17251D]">{obs.ndvi}</strong>
                  </span>
                  <span className="text-[#718078]">
                    Cloud Cover: <strong className="text-[#17251D]">{obs.cloudCoverPercent}%</strong>
                  </span>
                  <span className="rounded bg-[#DCEFE3] px-2 py-0.5 text-[10px] font-bold text-[#123D2C]">
                    {(obs.confidenceScore * 100).toFixed(0)}% Conf.
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Selected Pass Analysis & Indices */}
        {selectedObs && (
          <div className="space-y-6 lg:col-span-2">
            {/* Field Overview Card */}
            <div className="rounded-2xl border border-[#E3EAE5] bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-[#E3EAE5] pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#17251D]">
                    {associatedFarm?.name || 'Farm Plot'}
                  </h3>
                  <p className="text-xs text-[#718078]">
                    Farmer: <strong>{associatedFarmer?.fullName}</strong> ({associatedFarmer?.farmerId}) • Village: {associatedFarm?.village}
                  </p>
                </div>
                <div className="text-right">
                  <span className="rounded-full bg-[#DCEFE3] px-3 py-1 text-xs font-bold capitalize text-[#123D2C]">
                    Status: {selectedObs.vegetationCondition}
                  </span>
                  <span className="block mt-1 text-[11px] text-[#718078]">
                    Pass: {new Date(selectedObs.observationDate).toUTCString()}
                  </span>
                </div>
              </div>

              {/* Spectral Index Breakdown Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* NDVI Card */}
                <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#17251D]">NDVI</span>
                    <span className="font-mono text-base font-bold text-[#23865A]">{selectedObs.ndvi}</span>
                  </div>
                  <p className="text-[11px] text-[#718078]">Normalized Difference Vegetation Index</p>
                  <div className="h-1.5 w-full rounded-full bg-[#E3EAE5]">
                    <div
                      className="h-full rounded-full bg-[#23865A]"
                      style={{ width: `${Math.min(100, selectedObs.ndvi * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[#718078]">Canopy Vigor: Vigorous photosynthesis</span>
                </div>

                {/* NDWI Card */}
                <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#17251D]">NDWI</span>
                    <span className="font-mono text-base font-bold text-[#3979A8]">{selectedObs.ndwi}</span>
                  </div>
                  <p className="text-[11px] text-[#718078]">Normalized Difference Water Index</p>
                  <div className="h-1.5 w-full rounded-full bg-[#E3EAE5]">
                    <div
                      className="h-full rounded-full bg-[#3979A8]"
                      style={{ width: `${Math.min(100, (selectedObs.ndwi + 0.2) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[#718078]">Surface Water Proxy: Adequate canopy hydration</span>
                </div>

                {/* EVI Card */}
                <div className="rounded-xl border border-[#E3EAE5] bg-[#FDFEFE] p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#17251D]">EVI</span>
                    <span className="font-mono text-base font-bold text-[#123D2C]">{selectedObs.evi}</span>
                  </div>
                  <p className="text-[11px] text-[#718078]">Enhanced Vegetation Index</p>
                  <div className="h-1.5 w-full rounded-full bg-[#E3EAE5]">
                    <div
                      className="h-full rounded-full bg-[#123D2C]"
                      style={{ width: `${Math.min(100, selectedObs.evi * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[#718078]">Atmospherically corrected canopy density</span>
                </div>
              </div>

              {/* Data Quality & Cloud Masking Quality Metrics */}
              <div className="rounded-xl border border-[#E3EAE5] bg-[#F6F8F4] p-4 text-xs space-y-2">
                <h4 className="font-bold text-[#17251D]">Data Quality & Atmospheric Validation</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[#718078]">
                  <div>
                    <span>Cloud Cover:</span>
                    <p className="font-semibold text-[#17251D]">{selectedObs.cloudCoverPercent}% (Clear sky)</p>
                  </div>
                  <div>
                    <span>Scene Masking:</span>
                    <p className="font-semibold text-[#23865A]">SCL Cloud Mask Applied</p>
                  </div>
                  <div>
                    <span>Confidence Score:</span>
                    <p className="font-semibold text-[#17251D]">{(selectedObs.confidenceScore * 100).toFixed(0)}%</p>
                  </div>
                  <div>
                    <span>15-Day Trend:</span>
                    <p className="font-semibold text-[#17251D]">
                      {selectedObs.historicalDeltaPercent > 0 ? '+' : ''}
                      {selectedObs.historicalDeltaPercent}% vs baseline
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[#718078] italic">
                  Algorithm Advisory: "{selectedObs.notes}"
                </p>
              </div>

              {/* Crop Calendar Correlation */}
              {associatedCrop && (
                <div className="rounded-xl border border-[#DCEFE3] bg-[#FDFEFE] p-4 text-xs space-y-2">
                  <h4 className="font-bold text-[#123D2C]">Crop Calendar Cross-Correlation</h4>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-[#718078] gap-2">
                    <div>
                      Crop: <strong className="text-[#17251D]">{associatedCrop.cropName}</strong> (Sown: {associatedCrop.sowingDate})
                    </div>
                    <div>
                      Growth Stage: <strong className="text-[#17251D]">{associatedCrop.currentStageName}</strong> (Day {associatedCrop.currentStageDay})
                    </div>
                    <span className="rounded bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold uppercase text-[#D97706]">
                      Water Demand: {associatedCrop.waterDemandLevel}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
