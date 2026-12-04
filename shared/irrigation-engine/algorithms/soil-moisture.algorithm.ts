import type { SoilRule } from '../irrigation-engine.types.ts';

export interface SoilMoistureEvaluation {
  soilType: string;
  fieldCapacityPct: number;
  permanentWiltingPointPct: number;
  managementAllowedDepletion: number;
  readilyAvailableWaterPct: number; // RAW = (FC - PWP) * MAD
  triggerMoisturePct: number; // FC - RAW
  currentMoisturePct: number;
  depletionPct: number; // FC - Current
  thresholdReached: boolean;
  deficitRatio: number; // >= 1.0 means RAW depleted
}

/**
 * Rule-based soil moisture trigger using RAW = (FC - PWP) * MAD and Depletion = FC - Current.
 */
export function evaluateSoilMoisture(
  soilRule: SoilRule,
  currentMoisturePct: number
): SoilMoistureEvaluation {
  const fc = soilRule.fieldCapacityPct;
  const pwp = soilRule.permanentWiltingPointPct;
  const mad = soilRule.managementAllowedDepletion;

  const raw = Number(((fc - pwp) * mad).toFixed(2));
  const depletion = Number(Math.max(0, fc - currentMoisturePct).toFixed(2));
  const triggerMoisturePct = Number((fc - raw).toFixed(2));
  const deficitRatio = raw > 0 ? Number((depletion / raw).toFixed(2)) : 0;

  return {
    soilType: soilRule.soilType,
    fieldCapacityPct: fc,
    permanentWiltingPointPct: pwp,
    managementAllowedDepletion: mad,
    readilyAvailableWaterPct: raw,
    triggerMoisturePct,
    currentMoisturePct,
    depletionPct: depletion,
    thresholdReached: depletion >= raw,
    deficitRatio,
  };
}
