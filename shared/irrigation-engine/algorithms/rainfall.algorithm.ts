import type { CropStageRule, SoilRule } from '../irrigation-engine.types.ts';
import { IRRIGATION_SAFETY_RULES } from '../rules/irrigation-rules.ts';

export interface RainfallEvaluation {
  recentRainfallMm: number;
  forecastRainfall24hMm: number;
  forecastConfidencePct: number;
  effectiveRainfallMm: number;
  sufficientToDefer: boolean;
  blockedByCriticalStageSafety: boolean;
}

export function evaluateRainfallAdjustment(params: {
  recentRainfallMm?: number | null;
  forecastRainfall24hMm?: number | null;
  forecastPrecipitationProbPct?: number | null;
  soilRule: SoilRule;
  stage: CropStageRule;
  soilThresholdReached: boolean;
}): RainfallEvaluation {
  const recent = Math.max(0, params.recentRainfallMm ?? 0);
  const forecast = Math.max(0, params.forecastRainfall24hMm ?? 0);
  const confidence = Math.max(0, Math.min(100, params.forecastPrecipitationProbPct ?? 0));

  // Weight forecast rainfall only when confidence meets configurable threshold
  const confidentForecast =
    confidence >= IRRIGATION_SAFETY_RULES.minConfidenceRainPostponePct
      ? forecast * (confidence / 100)
      : 0;

  const effectiveRainfallMm = Number(
    ((recent + confidentForecast) * params.soilRule.effectiveRainfallFactor).toFixed(2)
  );

  const meetsDeferAmount =
    effectiveRainfallMm >= IRRIGATION_SAFETY_RULES.minEffectiveRainfallMmToDefer;

  // Safety guard: never auto-postpone critical growth stages if soil is already depleted
  const blockedByCriticalStageSafety =
    meetsDeferAmount &&
    (!params.stage.allowRainPostponement || params.stage.isCriticalStage) &&
    params.soilThresholdReached;

  return {
    recentRainfallMm: recent,
    forecastRainfall24hMm: forecast,
    forecastConfidencePct: confidence,
    effectiveRainfallMm,
    sufficientToDefer: meetsDeferAmount && !blockedByCriticalStageSafety,
    blockedByCriticalStageSafety,
  };
}
