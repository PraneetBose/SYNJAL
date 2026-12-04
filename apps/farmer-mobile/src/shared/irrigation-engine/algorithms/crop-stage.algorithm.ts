import type { CropRule, CropStageRule } from '../irrigation-engine.types.ts';

export interface CropStageEvaluation {
  daysSinceSowing: number;
  stage: CropStageRule;
  isCriticalStage: boolean;
  isMaturityNoWaterStage: boolean;
  daysSinceLastIrrigation: number | null;
  minIntervalSatisfied: boolean;
  maxIntervalExceeded: boolean;
}

export function evaluateCropStage(
  cropRule: CropRule,
  sowingDate: string,
  currentDateIso?: string,
  lastIrrigationAtIso?: string | null
): CropStageEvaluation {
  const nowMs = currentDateIso ? Date.parse(currentDateIso) : Date.now();
  const sownMs = Date.parse(sowingDate);
  const rawDays = Number.isFinite(sownMs)
    ? Math.floor((nowMs - sownMs) / 86400000) + 1
    : 1;
  const daysSinceSowing = Math.max(1, rawDays);

  const stage =
    cropRule.stages.find((s) => daysSinceSowing >= s.startDay && daysSinceSowing <= s.endDay) ||
    cropRule.stages[cropRule.stages.length - 1];

  let daysSinceLastIrrigation: number | null = null;
  if (lastIrrigationAtIso) {
    const lastMs = Date.parse(lastIrrigationAtIso);
    if (Number.isFinite(lastMs)) {
      daysSinceLastIrrigation = Math.max(0, Math.floor((nowMs - lastMs) / 86400000));
    }
  }

  const minIntervalSatisfied =
    daysSinceLastIrrigation === null || daysSinceLastIrrigation >= stage.minIntervalDays;
  const maxIntervalExceeded =
    daysSinceLastIrrigation !== null && daysSinceLastIrrigation >= stage.maxIntervalDays;

  return {
    daysSinceSowing,
    stage,
    isCriticalStage: stage.isCriticalStage,
    isMaturityNoWaterStage: stage.targetDepthMm <= 0,
    daysSinceLastIrrigation,
    minIntervalSatisfied,
    maxIntervalExceeded,
  };
}
