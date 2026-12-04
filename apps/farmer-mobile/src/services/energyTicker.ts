import { useMemo } from 'react';
import {
  resolveDiscomForDistrict,
  resolveCropRule,
  evaluateLocationTariffAndCost,
  type OdishaDiscomCode,
} from '../shared/irrigation-engine/index.ts';

export interface EnergyTickPoint {
  discom: OdishaDiscomCode;
  discomName: string;
  tariffOrderRef: string;
  ratePerUnit: number; // ₹ per kWh effective OERC rate right now
  standardRatePerUnit: number; // ₹1.50/kWh LT base rate
  htRatePerUnit: number; // ₹1.40/kVAh HT base rate
  solarWindowRate: number; // Effective rate during 08:00-16:00 Solar Hours
  unitsConsumed: number; // Estimated kWh for recommended plot irrigation
  estimatedBillInr: number; // Deterministic OERC electricity cost for plot irrigation
  dowrWaterFeeInr: number; // DoWR Table 10.3 / 10.4 crop water rate for plot
  totalIrrigationCostInr: number; // Electricity + Water rate total
  savingsInr: number; // Savings when irrigating in optimal/solar window
  deltaRate: number;
  deltaPercent: number;
  highRate: number;
  lowRate: number;
  history: number[]; // Deterministic 24-hour OERC ToD / agricultural rate curve (00:00..23:00)
  isHighTariff: boolean;
  isSolarHours: boolean;
  recommendedWindow: string;
  timestamp: string;
}

/**
 * Location-Based OERC FY 2026-27 Tariff & Rule-Based Cost of Irrigation Calculator.
 * Replaces random-walk prototype numbers with deterministic Odisha DISCOM rates
 * (TPWODL, TPCODL, TPNODL, TPSODL) + DoWR Tables 10.3/10.4 water pricing.
 */
export function useLocationEnergyTariff(params: {
  district?: string;
  plotAreaAcres?: number;
  cropId?: string;
  cropName?: string;
  grossRequirementM3?: number | null;
  isMegaLiftScheme?: boolean;
}): EnergyTickPoint {
  const district = params.district || 'Sambalpur';
  const plotAreaAcres = params.plotAreaAcres && params.plotAreaAcres > 0 ? params.plotAreaAcres : 1.0;
  const grossM3 = params.grossRequirementM3 ?? 120;

  return useMemo(() => {
    const discomCfg = resolveDiscomForDistrict(district);
    const cropRule = resolveCropRule(params.cropId, params.cropName);
    const nowHour = new Date().getHours();

    const cost = evaluateLocationTariffAndCost({
      district,
      plotAreaAcres,
      cropRule,
      grossRequirementM3: grossM3,
      isMegaLiftScheme: params.isMegaLiftScheme,
      currentHour: nowHour,
    });

    // Deterministic 24-hour curve reflecting OERC ToD hours (Solar 08-16, Peak 18-24, Normal 00-08 & 16-18)
    const history: number[] = Array.from({ length: 12 }, (_, idx) => {
      const hr = idx * 2;
      if (params.isMegaLiftScheme) {
        return hr >= 8 && hr < 16 ? cost.solarWindowRateInrPerUnit : cost.peakOrStandardRateInrPerUnit;
      }
      // For LT Ag, flat ₹1.50/kWh with ₹0.10 prompt-payment rebate (₹1.40/kWh) vs GP Peak ₹6.82
      return hr >= 8 && hr < 16
        ? cost.solarWindowRateInrPerUnit
        : hr >= 18
        ? discomCfg.ltIrrigationRateInrPerKwh
        : cost.effectiveEnergyRateInrPerUnit;
    });

    const isSolarHours =
      nowHour >= discomCfg.solarHours.startHour && nowHour < discomCfg.solarHours.endHour;
    const isPeakHours =
      nowHour >= discomCfg.peakHours.startHour && nowHour < discomCfg.peakHours.endHour;

    const deltaRate = Number((cost.effectiveEnergyRateInrPerUnit - cost.peakOrStandardRateInrPerUnit).toFixed(2));
    const deltaPercent =
      cost.peakOrStandardRateInrPerUnit > 0
        ? Number(((deltaRate / cost.peakOrStandardRateInrPerUnit) * 100).toFixed(1))
        : 0;

    return {
      discom: discomCfg.discom,
      discomName: discomCfg.discomName,
      tariffOrderRef: discomCfg.tariffOrderRef,
      ratePerUnit: cost.effectiveEnergyRateInrPerUnit,
      standardRatePerUnit: discomCfg.ltIrrigationRateInrPerKwh,
      htRatePerUnit: discomCfg.htIrrigationRateInrPerKvah,
      solarWindowRate: cost.solarWindowRateInrPerUnit,
      unitsConsumed: cost.estimatedEnergyKwh,
      estimatedBillInr: cost.estimatedElectricityCostInr,
      dowrWaterFeeInr: cost.estimatedPlotSeasonalWaterFeeInr,
      totalIrrigationCostInr: Number(
        (cost.estimatedElectricityCostInr + cost.estimatedPlotSeasonalWaterFeeInr).toFixed(2)
      ),
      savingsInr: cost.estimatedSavingsInr,
      deltaRate,
      deltaPercent,
      highRate: Math.max(cost.peakOrStandardRateInrPerUnit, discomCfg.ltIrrigationRateInrPerKwh),
      lowRate: cost.solarWindowRateInrPerUnit,
      history,
      isHighTariff: Boolean(params.isMegaLiftScheme && isPeakHours),
      isSolarHours,
      recommendedWindow: cost.recommendedOperatingWindow,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  }, [
    district,
    plotAreaAcres,
    params.cropId,
    params.cropName,
    grossM3,
    params.isMegaLiftScheme,
  ]);
}

// Keep backward-compatible hook name for callers expecting default district/plot params
export function useLiveEnergyTicker(
  district?: string,
  plotAreaAcres?: number,
  cropId?: string,
  cropName?: string,
  grossRequirementM3?: number | null,
  isMegaLiftScheme?: boolean
): EnergyTickPoint {
  return useLocationEnergyTariff({
    district,
    plotAreaAcres,
    cropId,
    cropName,
    grossRequirementM3,
    isMegaLiftScheme,
  });
}

export function buildSparklinePath(
  values: number[],
  width: number,
  height: number,
  padding = 4
): string {
  if (!values || values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.15, max - min);
  const usableW = width - padding * 2;
  const usableH = height - padding * 2;

  return values
    .map((val, idx) => {
      const x = padding + (idx / (values.length - 1)) * usableW;
      const norm = (val - min) / span;
      const y = height - padding - norm * usableH;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}
