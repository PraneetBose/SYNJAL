/**
 * Unified Smart Water & Energy Advisor Orchestrator
 * Combines rule-based irrigation recommendations, bilingual explainers,
 * water loss monitoring, energy cost analytics, and traceable efficiency insights.
 */

import type { IrrigationEngineInput, RuleBasedRecommendation } from '../irrigation-engine.types.ts';
import { evaluateIrrigationRecommendation } from '../irrigation-engine.service.ts';
import {
  explainRecommendationBilingual,
  type BilingualExplainedRecommendation,
} from '../recommendation-explainer.ts';
import {
  evaluateWaterLossMonitoring,
  type WaterLossEvaluation,
  type WaterLossInput,
} from '../water-efficiency/water-loss.algorithm.ts';
import {
  evaluateEnergyAnalytics,
  type EnergyAnalyticsEvaluation,
  type EnergyAnalyticsInput,
} from '../energy-analytics/energy-analytics.algorithm.ts';
import {
  evaluateWaterEfficiencyInsights,
  type WaterEfficiencyInsight,
} from '../water-efficiency/water-insights.algorithm.ts';

export interface SmartWaterAdvisorInput {
  irrigationInput: IrrigationEngineInput;
  waterLossInput?: WaterLossInput | null;
  energyInput?: Partial<EnergyAnalyticsInput> | null;
  soilSensorTimestamp?: string | null;
  weatherTimestamp?: string | null;
}

export interface SmartWaterAdvisorReport {
  recommendation: RuleBasedRecommendation;
  explanation: BilingualExplainedRecommendation;
  waterLoss: WaterLossEvaluation;
  energyAnalytics: EnergyAnalyticsEvaluation;
  insights: WaterEfficiencyInsight[];
  generatedAt: string;
}

export function evaluateSmartWaterAdvisor(
  input: SmartWaterAdvisorInput
): SmartWaterAdvisorReport {
  const recommendation = evaluateIrrigationRecommendation(input.irrigationInput);
  const explanation = explainRecommendationBilingual(recommendation);

  const waterLoss = evaluateWaterLossMonitoring(
    input.waterLossInput || {
      schemeId: input.irrigationInput.schemeId,
      schemeName: input.irrigationInput.schemeName,
    }
  );

  const primaryPump =
    input.irrigationInput.pumps?.find((p) => p.status === 'idle' || p.status === 'running') ||
    input.irrigationInput.pumps?.[0] ||
    null;

  const energyAnalytics = evaluateEnergyAnalytics({
    district: input.irrigationInput.district,
    isMegaLiftScheme: input.irrigationInput.isMegaLiftScheme,
    currentHour: new Date(recommendation.generatedAt).getHours(),
    estimatedWaterVolumeLitres: recommendation.estimatedWaterRequirementLitres,
    pumpRatingKw: primaryPump?.ratingKw ?? null,
    pumpFlowRateLps: primaryPump?.flowRateLps ?? null,
    ...(input.energyInput || {}),
  });

  const insights = evaluateWaterEfficiencyInsights({
    recommendation,
    waterLoss,
    energyAnalytics,
    soilSensorTimestamp: input.soilSensorTimestamp || input.irrigationInput.soilMoistureRecordedAtIso,
    weatherTimestamp: input.weatherTimestamp,
  });

  return {
    recommendation,
    explanation,
    waterLoss,
    energyAnalytics,
    insights,
    generatedAt: recommendation.generatedAt,
  };
}
