import type {
  CropRule,
  IrrigationCostEstimate,
  PumpInput,
} from '../irrigation-engine.types.ts';
import {
  IRRIGATION_SAFETY_RULES,
  resolveDiscomForDistrict,
} from '../rules/irrigation-rules.ts';

/**
 * Location-based OERC Retail Tariff (FY 2026-27 w.e.f. 01.04.2026) +
 * DoWR Compulsory / Rabi Water Pricing (Tables 10.3 & 10.4, Gazette No. 494).
 */
export function evaluateLocationTariffAndCost(params: {
  district: string;
  plotAreaAcres: number;
  cropRule: CropRule | null;
  grossRequirementM3: number;
  pump?: PumpInput | null;
  isMegaLiftScheme?: boolean;
  isHtConnection?: boolean;
  currentHour?: number;
}): IrrigationCostEstimate {
  const discomCfg = resolveDiscomForDistrict(params.district);
  const hour = params.currentHour ?? new Date().getHours();
  const inSolarWindow =
    hour >= discomCfg.solarHours.startHour && hour < discomCfg.solarHours.endHour;

  const flowLps = params.pump?.flowRateLps || 140;
  const ratingKw = params.pump?.ratingKw || 37;

  const requiredLitres = Math.max(0, params.grossRequirementM3 * 1000);
  const pumpingHours =
    requiredLitres > 0 ? Math.max(0.25, requiredLitres / (flowLps * 3600)) : 0;

  // Approximate farmer share of lift pump energy (scaled cleanly for plot volume delivered)
  const estimatedEnergyKwh = Number((ratingKw * pumpingHours).toFixed(2));

  let effectiveRate = discomCfg.ltIrrigationRateInrPerKwh - discomCfg.ltPromptRebatePerKwh; // ₹1.40/kWh net (₹1.50 gross)
  let solarRate = effectiveRate;
  let peakRate = discomCfg.ltIrrigationRateInrPerKwh;
  let tariffCategory = 'LT Irrigation Pumping & Agriculture (OERC Sl. 3)';
  let recommendedWindow = '08:00–16:00 IST (Off-Peak Grid / Solar Hours)';

  if (params.isMegaLiftScheme) {
    // OERC Clause (xxxii): GP rate base ~₹6.20/kVAh with ₹2.00 rebate in Solar Hours, ₹1.00 outside Solar Hours
    const baseGpRate = 6.2;
    solarRate = Number((baseGpRate - discomCfg.megaLiftSolarRebateInrPerUnit).toFixed(2));
    peakRate = Number((baseGpRate - discomCfg.megaLiftNonSolarRebateInrPerUnit).toFixed(2));
    effectiveRate = inSolarWindow ? solarRate : peakRate;
    tariffCategory = 'Mega Lift Scheme (OERC Clause xxxii Solar Rebate)';
    recommendedWindow = '08:00–16:00 IST (Solar Hours: ₹2.00/kVAh Rebate)';
  } else if (params.isHtConnection) {
    effectiveRate = Number(
      (discomCfg.htIrrigationRateInrPerKvah - discomCfg.ltPromptRebatePerKwh).toFixed(2)
    );
    solarRate = effectiveRate;
    peakRate = discomCfg.htIrrigationRateInrPerKvah;
    tariffCategory = 'HT Irrigation Pumping & Agriculture (OERC Sl. 15)';
    recommendedWindow = '08:00–16:00 & 00:00–08:00 IST (Lowest Voltage Drop)';
  }

  const estimatedElectricityCostInr = Number((estimatedEnergyKwh * effectiveRate).toFixed(2));
  const peakCost = Number((estimatedEnergyKwh * peakRate).toFixed(2));
  const solarCost = Number((estimatedEnergyKwh * solarRate).toFixed(2));
  const estimatedSavingsInr = Number(Math.max(0, peakCost - solarCost).toFixed(2));

  const dowrRate = params.cropRule?.dowrWaterRateInrPerHaYr ?? 250;
  const plotHa = params.plotAreaAcres * IRRIGATION_SAFETY_RULES.acresToHectaresFactor;
  const estimatedPlotSeasonalWaterFeeInr = Number((dowrRate * plotHa).toFixed(2));

  return {
    discom: discomCfg.discom,
    discomName: discomCfg.discomName,
    tariffCategory,
    effectiveEnergyRateInrPerUnit: effectiveRate,
    estimatedEnergyKwh,
    estimatedElectricityCostInr,
    solarWindowRateInrPerUnit: solarRate,
    peakOrStandardRateInrPerUnit: peakRate,
    estimatedSavingsInr,
    dowrCropWaterRateInrPerHaYr: dowrRate,
    estimatedPlotSeasonalWaterFeeInr,
    recommendedOperatingWindow: recommendedWindow,
  };
}
