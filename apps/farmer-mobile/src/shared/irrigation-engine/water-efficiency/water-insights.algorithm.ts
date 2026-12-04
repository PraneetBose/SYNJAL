/**
 * Water & Energy Efficiency Insights Generator
 * Only emits insights supported by valid, non-stale data and always records
 * reason, sourceData, timestamp, and measurementStatus ('measured' vs 'estimated').
 */

import type { RuleBasedRecommendation } from '../irrigation-engine.types.ts';
import type { WaterLossEvaluation } from './water-loss.algorithm.ts';
import type { EnergyAnalyticsEvaluation } from '../energy-analytics/energy-analytics.algorithm.ts';

export type EfficiencyInsightType =
  | 'SUFFICIENT_RECENT_RAINFALL'
  | 'SOIL_MOISTURE_BELOW_THRESHOLD'
  | 'WATER_DELIVERY_DIFFERENCE'
  | 'HIGH_PUMP_ENERGY_USAGE';

export interface WaterEfficiencyInsight {
  id: string;
  type: EfficiencyInsightType;
  severity: 'info' | 'warning' | 'critical';
  titleEn: string;
  titleOr: string;
  messageEn: string;
  messageOr: string;
  reason: string;
  sourceData: string;
  timestamp: string;
  measurementStatus: 'measured' | 'estimated';
}

export function evaluateWaterEfficiencyInsights(params: {
  recommendation: RuleBasedRecommendation;
  waterLoss?: WaterLossEvaluation | null;
  energyAnalytics?: EnergyAnalyticsEvaluation | null;
  soilSensorTimestamp?: string | null;
  weatherTimestamp?: string | null;
  waterLossDifferenceThresholdPct?: number;
  highEnergyIncreaseThresholdPct?: number;
}): WaterEfficiencyInsight[] {
  const insights: WaterEfficiencyInsight[] = [];
  const rec = params.recommendation;
  const nowIso = rec.generatedAt;
  const lossThreshold = params.waterLossDifferenceThresholdPct ?? 15;
  const energyThreshold = params.highEnergyIncreaseThresholdPct ?? 15;

  // 1. Soil moisture below validated crop/soil threshold (only when live sensor was valid)
  if (
    rec.dataQualitySufficient &&
    rec.reasonCodes.includes('SOIL_MOISTURE_BELOW_THRESHOLD')
  ) {
    const soilDetails = rec.calculationDetails?.soil as
      | { currentMoisturePct?: number; triggerMoisturePct?: number }
      | undefined;
    insights.push({
      id: `insight_soil_low_${rec.plotId}`,
      type: 'SOIL_MOISTURE_BELOW_THRESHOLD',
      severity: rec.priority === 'CRITICAL' ? 'critical' : 'warning',
      titleEn: 'Soil Moisture Below Threshold',
      titleOr: 'ମାଟି ଆର୍ଦ୍ରତା ସୀମାରୁ କମ୍ ଅଛି',
      messageEn: `Soil moisture (${soilDetails?.currentMoisturePct ?? '--'}%) is below the validated crop threshold (${soilDetails?.triggerMoisturePct ?? '--'}%).`,
      messageOr: `ମାଟିର ଆର୍ଦ୍ରତା (${soilDetails?.currentMoisturePct ?? '--'}%) ଫସଲ ପାଇଁ ନିର୍ଦ୍ଧାରିତ ସୀମା (${soilDetails?.triggerMoisturePct ?? '--'}%) ଠାରୁ କମ୍ ଅଛି।`,
      reason: 'Depletion >= RAW ((FC - PWP) x MAD) for plot soil and active crop stage.',
      sourceData: 'Live field soil moisture sensor (ESP32/LM393) + validated soil rules',
      timestamp: params.soilSensorTimestamp || nowIso,
      measurementStatus: 'measured',
    });
  }

  // 2. Irrigation may be unnecessary because recent rainfall is sufficient
  if (rec.reasonCodes.includes('SUFFICIENT_EFFECTIVE_RAINFALL')) {
    const rainDetails = rec.calculationDetails?.rainfall as
      | { effectiveRainfallMm?: number; recentRainfallMm?: number }
      | undefined;
    insights.push({
      id: `insight_rain_ok_${rec.plotId}`,
      type: 'SUFFICIENT_RECENT_RAINFALL',
      severity: 'info',
      titleEn: 'Rainfall Covers Crop Need',
      titleOr: 'ବର୍ଷା ଜଳ ଯଥେଷ୍ଟ ଅଛି',
      messageEn: `Irrigation may be unnecessary because recent/effective rainfall (${rainDetails?.effectiveRainfallMm ?? '--'} mm effective) is sufficient.`,
      messageOr: `ନିକଟସ୍ଥ/ପ୍ରଭାବୀ ବର୍ଷା (${rainDetails?.effectiveRainfallMm ?? '--'} ମିମି) ପର୍ଯ୍ୟାପ୍ତ ଥିବାରୁ ବର୍ତ୍ତମାନ ଜଳସେଚନ ଆବଶ୍ୟକ ନ ହୋଇପାରେ।`,
      reason: 'Effective rainfall meets deferment floor outside non-deferrable critical stages.',
      sourceData: 'Open-Meteo plot rainfall + soil drainage rainfall factor',
      timestamp: params.weatherTimestamp || nowIso,
      measurementStatus: 'estimated',
    });
  }

  // 3. Water delivery readings differ from pump discharge readings (only if monitoring active & non-simulated)
  const wl = params.waterLoss;
  if (
    wl &&
    wl.status === 'MONITORING_ACTIVE' &&
    !wl.isSimulated &&
    wl.lossPercentage !== null &&
    wl.lossPercentage >= lossThreshold &&
    wl.measurementStatus !== 'unavailable'
  ) {
    insights.push({
      id: `insight_water_diff_${rec.plotId}`,
      type: 'WATER_DELIVERY_DIFFERENCE',
      severity: wl.lossPercentage >= 25 ? 'critical' : 'warning',
      titleEn: 'Water Delivery Difference Detected',
      titleOr: 'ଜଳ ଯୋଗାଣ ଓ ଉତ୍ତୋଳନରେ ପାର୍ଥକ୍ୟ',
      messageEn: `Water delivery readings differ from pump discharge readings by ${wl.lossPercentage}% (${(wl.unaccountedWaterLitres ?? 0).toLocaleString('en-IN')} L). Inspect unmetered outlets, evaporation, or meter sync.`,
      messageOr: `ପମ୍ପ ଉତ୍ତୋଳନ ଓ ଜଳ ଯୋଗାଣ ମାପ ମଧ୍ୟରେ ${wl.lossPercentage}% ପାର୍ଥକ୍ୟ ଦେଖାଯାଇଛି।`,
      reason: `(Pumped - Delivered) / Pumped = ${wl.lossPercentage}% (>= ${lossThreshold}% notice floor).`,
      sourceData: `${wl.schemeName} intake vs outlet flow audit`,
      timestamp: wl.recordedAtIso || wl.periodEnd || nowIso,
      measurementStatus: wl.measurementStatus,
    });
  }

  // 4. Pump energy consumption increased compared with baseline (measured only)
  const ea = params.energyAnalytics;
  if (
    ea &&
    ea.dataBasis === 'measured' &&
    !ea.isSimulated &&
    ea.energyDeviationPct !== null &&
    ea.energyDeviationPct >= energyThreshold
  ) {
    insights.push({
      id: `insight_energy_high_${rec.plotId}`,
      type: 'HIGH_PUMP_ENERGY_USAGE',
      severity: ea.energyDeviationPct >= 30 ? 'critical' : 'warning',
      titleEn: 'Elevated Pump Energy Consumption',
      titleOr: 'ପମ୍ପ ବିଦ୍ୟୁତ ବ୍ୟବହାର ବୃଦ୍ଧି ପାଇଛି',
      messageEn: `Pump energy consumption has increased by ${ea.energyDeviationPct}% compared with its baseline (${ea.energyIntensityKwhPer1000L} vs ${ea.baselineEnergyIntensityKwhPer1000L} kWh/1,000L).`,
      messageOr: `ପମ୍ପର ବିଦ୍ୟୁତ ଖର୍ଚ୍ଚ ବେସଲାଇନ୍ ଠାରୁ ${ea.energyDeviationPct}% ଅଧିକ ରହିଛି।`,
      reason: 'Measured kWh per 1,000L exceeds configured scheme energy baseline.',
      sourceData: `${ea.discom} scheme energy meter audit`,
      timestamp: ea.recordedAtIso || nowIso,
      measurementStatus: 'measured',
    });
  }

  return insights;
}
