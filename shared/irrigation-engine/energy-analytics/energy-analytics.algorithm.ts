/**
 * Energy & Operating Cost Analytics Module
 * Distinguishes measured utility/meter kWh & runtime from estimated figures,
 * applies real district OERC FY 2026-27 tariffs, and never invents efficiency assumptions.
 */

import { resolveDiscomForDistrict } from '../rules/irrigation-rules.ts';
import type { OdishaDiscomCode } from '../irrigation-engine.types.ts';

export interface EnergyAnalyticsInput {
  district: string;
  isMegaLiftScheme?: boolean;
  isHtConnection?: boolean;
  currentHour?: number;

  // Measured / Audit fields (optional; missing -> unsupported/unavailable cleanly)
  measuredRuntimeHours?: number | null;
  measuredEnergyKwh?: number | null;
  measuredElectricityCostInr?: number | null;
  waterPumpedLitres?: number | null;
  waterDeliveredLitres?: number | null;
  baselineEnergyIntensityKwhPer1000L?: number | null;
  isSimulated?: boolean;
  recordedAtIso?: string | null;

  // Fallback estimation context ONLY when plot requirement is known
  estimatedWaterVolumeLitres?: number | null;
  pumpRatingKw?: number | null;
  pumpFlowRateLps?: number | null;
}

export interface EnergyAnalyticsEvaluation {
  status: 'MEASURED_ACTIVE' | 'ESTIMATED_ADVISORY' | 'UNSUPPORTED_NO_ENERGY_METER';
  dataBasis: 'measured' | 'estimated' | 'unavailable';
  efficiencyAssumed: false;
  isSimulated: boolean;
  discom: OdishaDiscomCode;
  discomName: string;
  tariffOrderRef: string;
  applicableRateInrPerUnit: number;
  recordedAtIso: string | null;
  pumpRuntimeHours: number | null;
  electricityConsumedKwh: number | null;
  estimatedElectricityCostInr: number | null;
  waterDeliveredPerKwhLitres: number | null;
  energyCostPerM3Inr: number | null;
  energyIntensityKwhPer1000L: number | null;
  baselineEnergyIntensityKwhPer1000L: number | null;
  energyDeviationPct: number | null;
  summaryEn: string;
  summaryOr: string;
}

function getApplicableOercRate(
  district: string,
  isMegaLift?: boolean,
  isHt?: boolean,
  hour = 12
) {
  const cfg = resolveDiscomForDistrict(district);
  if (isMegaLift) {
    const inSolar = hour >= cfg.solarHours.startHour && hour < cfg.solarHours.endHour;
    const baseGp = 6.2;
    const rebate = inSolar ? cfg.megaLiftSolarRebateInrPerUnit : cfg.megaLiftNonSolarRebateInrPerUnit;
    return {
      cfg,
      rate: Number((baseGp - rebate).toFixed(2)),
    };
  }
  if (isHt) {
    return {
      cfg,
      rate: Number((cfg.htIrrigationRateInrPerKvah - cfg.ltPromptRebatePerKwh).toFixed(2)),
    };
  }
  return {
    cfg,
    rate: Number((cfg.ltIrrigationRateInrPerKwh - cfg.ltPromptRebatePerKwh).toFixed(2)),
  };
}

export function evaluateEnergyAnalytics(
  input: EnergyAnalyticsInput
): EnergyAnalyticsEvaluation {
  const { cfg, rate } = getApplicableOercRate(
    input.district,
    input.isMegaLiftScheme,
    input.isHtConnection,
    input.currentHour ?? new Date().getHours()
  );
  const isSimulated = Boolean(input.isSimulated);

  const hasMeasuredEnergy =
    typeof input.measuredEnergyKwh === 'number' &&
    Number.isFinite(input.measuredEnergyKwh) &&
    input.measuredEnergyKwh > 0 &&
    !isSimulated;

  const deliveredLitres =
    typeof input.waterDeliveredLitres === 'number' &&
    Number.isFinite(input.waterDeliveredLitres) &&
    input.waterDeliveredLitres >= 0
      ? input.waterDeliveredLitres
      : null;

  const pumpedLitres =
    typeof input.waterPumpedLitres === 'number' &&
    Number.isFinite(input.waterPumpedLitres) &&
    input.waterPumpedLitres > 0
      ? input.waterPumpedLitres
      : null;

  if (hasMeasuredEnergy) {
    const kwh = Number((input.measuredEnergyKwh as number).toFixed(2));
    const cost =
      typeof input.measuredElectricityCostInr === 'number' &&
      Number.isFinite(input.measuredElectricityCostInr) &&
      input.measuredElectricityCostInr >= 0
        ? Number(input.measuredElectricityCostInr.toFixed(2))
        : Number((kwh * rate).toFixed(2));

    let runtimeHours: number | null =
      typeof input.measuredRuntimeHours === 'number' &&
      Number.isFinite(input.measuredRuntimeHours) &&
      input.measuredRuntimeHours >= 0
        ? Number(input.measuredRuntimeHours.toFixed(2))
        : null;

    if (
      runtimeHours === null &&
      typeof input.pumpRatingKw === 'number' &&
      input.pumpRatingKw > 0
    ) {
      runtimeHours = Number((kwh / input.pumpRatingKw).toFixed(2));
    }

    const effectiveWaterLitres = deliveredLitres ?? pumpedLitres;
    const waterPerKwh =
      effectiveWaterLitres !== null && kwh > 0
        ? Number((effectiveWaterLitres / kwh).toFixed(1))
        : null;
    const costPerM3 =
      effectiveWaterLitres !== null && effectiveWaterLitres > 0
        ? Number(((cost * 1000) / effectiveWaterLitres).toFixed(2))
        : null;
    const intensityPer1000L =
      pumpedLitres !== null && pumpedLitres > 0
        ? Number(((kwh * 1000) / pumpedLitres).toFixed(4))
        : effectiveWaterLitres !== null && effectiveWaterLitres > 0
        ? Number(((kwh * 1000) / effectiveWaterLitres).toFixed(4))
        : null;

    const baseline =
      typeof input.baselineEnergyIntensityKwhPer1000L === 'number' &&
      input.baselineEnergyIntensityKwhPer1000L > 0
        ? input.baselineEnergyIntensityKwhPer1000L
        : null;

    const deviationPct =
      baseline !== null && intensityPer1000L !== null
        ? Number((((intensityPer1000L - baseline) / baseline) * 100).toFixed(1))
        : null;

    return {
      status: 'MEASURED_ACTIVE',
      dataBasis: 'measured',
      efficiencyAssumed: false,
      isSimulated: false,
      discom: cfg.discom,
      discomName: cfg.discomName,
      tariffOrderRef: cfg.tariffOrderRef,
      applicableRateInrPerUnit: rate,
      recordedAtIso: input.recordedAtIso || null,
      pumpRuntimeHours: runtimeHours,
      electricityConsumedKwh: kwh,
      estimatedElectricityCostInr: cost,
      waterDeliveredPerKwhLitres: waterPerKwh,
      energyCostPerM3Inr: costPerM3,
      energyIntensityKwhPer1000L: intensityPer1000L,
      baselineEnergyIntensityKwhPer1000L: baseline,
      energyDeviationPct: deviationPct,
      summaryEn: `Measured ${kwh} kWh (${cfg.discom} ₹${cost.toLocaleString('en-IN')})${waterPerKwh ? ` • ${waterPerKwh.toLocaleString('en-IN')} L/kWh` : ''}.`,
      summaryOr: `ମାପ ହୋଇଥିବା ବିଦ୍ୟୁତ ${kwh} kWh (${cfg.discom} ₹${cost.toLocaleString('en-IN')})${waterPerKwh ? ` • ${waterPerKwh.toLocaleString('en-IN')} ଲି./kWh` : ''}।`,
    };
  }

  // Advisory-only fallback ONLY if plot water demand AND scheme nameplate ratings are explicitly given
  if (
    typeof input.estimatedWaterVolumeLitres === 'number' &&
    input.estimatedWaterVolumeLitres > 0 &&
    typeof input.pumpRatingKw === 'number' &&
    input.pumpRatingKw > 0 &&
    typeof input.pumpFlowRateLps === 'number' &&
    input.pumpFlowRateLps > 0
  ) {
    const estHours = Number(
      (input.estimatedWaterVolumeLitres / (input.pumpFlowRateLps * 3600)).toFixed(2)
    );
    const estKwh = Number((estHours * input.pumpRatingKw).toFixed(2));
    const estCost = Number((estKwh * rate).toFixed(2));
    const waterPerKwh = estKwh > 0 ? Number((input.estimatedWaterVolumeLitres / estKwh).toFixed(1)) : null;
    const costPerM3 = Number(((estCost * 1000) / input.estimatedWaterVolumeLitres).toFixed(2));

    return {
      status: 'ESTIMATED_ADVISORY',
      dataBasis: 'estimated',
      efficiencyAssumed: false,
      isSimulated,
      discom: cfg.discom,
      discomName: cfg.discomName,
      tariffOrderRef: cfg.tariffOrderRef,
      applicableRateInrPerUnit: rate,
      recordedAtIso: input.recordedAtIso || null,
      pumpRuntimeHours: estHours,
      electricityConsumedKwh: estKwh,
      estimatedElectricityCostInr: estCost,
      waterDeliveredPerKwhLitres: waterPerKwh,
      energyCostPerM3Inr: costPerM3,
      energyIntensityKwhPer1000L: Number(((estKwh * 1000) / input.estimatedWaterVolumeLitres).toFixed(4)),
      baselineEnergyIntensityKwhPer1000L: input.baselineEnergyIntensityKwhPer1000L ?? null,
      energyDeviationPct: null,
      summaryEn: `Estimated from scheme nameplate flow & ${cfg.discom} rate ₹${rate.toFixed(2)}/unit (no live energy meter attached).`,
      summaryOr: `ଯୋଜନା କ୍ଷମତା ଓ ${cfg.discom} ଦର ₹${rate.toFixed(2)}/ୟୁନିଟ୍ ରୁ ଆନୁମାନିକ ହିସାବ (ଜୀବନ୍ତ ବିଦ୍ୟୁତ ମିଟର ସଂଯୋଗ ନାହିଁ)।`,
    };
  }

  return {
    status: 'UNSUPPORTED_NO_ENERGY_METER',
    dataBasis: 'unavailable',
    efficiencyAssumed: false,
    isSimulated,
    discom: cfg.discom,
    discomName: cfg.discomName,
    tariffOrderRef: cfg.tariffOrderRef,
    applicableRateInrPerUnit: rate,
    recordedAtIso: input.recordedAtIso || null,
    pumpRuntimeHours: null,
    electricityConsumedKwh: null,
    estimatedElectricityCostInr: null,
    waterDeliveredPerKwhLitres: null,
    energyCostPerM3Inr: null,
    energyIntensityKwhPer1000L: null,
    baselineEnergyIntensityKwhPer1000L: input.baselineEnergyIntensityKwhPer1000L ?? null,
    energyDeviationPct: null,
    summaryEn: `Energy monitoring unavailable (${cfg.discom} OERC rate: ₹${rate.toFixed(2)}/unit). Pump kWh meter readings have not been recorded for this scheme.`,
    summaryOr: `ବିଦ୍ୟୁତ ମିଟର ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ (${cfg.discom} OERC ଦର: ₹${rate.toFixed(2)}/ୟୁନିଟ୍)।`,
  };
}
