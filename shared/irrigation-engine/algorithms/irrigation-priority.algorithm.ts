import type { RecommendationPriority } from '../irrigation-engine.types.ts';

export interface PriorityResult {
  score: number; // 0..100 normalized
  priority: RecommendationPriority;
  breakdown: {
    soilDeficitPoints: number;
    cropStagePoints: number;
    intervalPoints: number;
    rainfallOffsetPoints: number;
    urgencyPoints: number;
  };
}

export function evaluateIrrigationPriority(params: {
  deficitRatio: number; // >= 1 means depleted past RAW
  isCriticalStage: boolean;
  waterSensitivity: 'low' | 'moderate' | 'high' | 'critical';
  maxIntervalExceeded: boolean;
  sufficientEffectiveRain: boolean;
  waterAvailable: boolean;
  farmerUrgency?: 'routine' | 'urgent' | 'critical';
}): PriorityResult {
  const soilDeficitPoints = Math.min(40, Math.round(Math.max(0, params.deficitRatio) * 30));

  const stageWeightMap = { low: 5, moderate: 15, high: 22, critical: 30 } as const;
  const cropStagePoints = stageWeightMap[params.waterSensitivity];

  const intervalPoints = params.maxIntervalExceeded ? 15 : 0;
  const rainfallOffsetPoints = params.sufficientEffectiveRain ? -25 : 0;

  const urgencyMap = { routine: 0, urgent: 8, critical: 15 } as const;
  const urgencyPoints = urgencyMap[params.farmerUrgency || 'routine'];

  const rawScore =
    soilDeficitPoints + cropStagePoints + intervalPoints + rainfallOffsetPoints + urgencyPoints;

  // Water scarcity reduces schedulable score slightly only if non-critical, never masks agronomic need
  const score = Math.max(0, Math.min(100, rawScore));

  let priority: RecommendationPriority = 'LOW';
  if (score >= 75 || (params.isCriticalStage && params.deficitRatio >= 1)) {
    priority = 'CRITICAL';
  } else if (score >= 55) {
    priority = 'HIGH';
  } else if (score >= 30) {
    priority = 'MEDIUM';
  }

  return {
    score,
    priority,
    breakdown: {
      soilDeficitPoints,
      cropStagePoints,
      intervalPoints,
      rainfallOffsetPoints,
      urgencyPoints,
    },
  };
}
