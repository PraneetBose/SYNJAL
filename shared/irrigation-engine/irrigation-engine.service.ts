import type {
  ConfidenceStatus,
  DecisionStatus,
  IrrigationEngineInput,
  ReasonCode,
  RuleBasedRecommendation,
} from './irrigation-engine.types.ts';
import { IRRIGATION_ENGINE_RULE_VERSION, IRRIGATION_SAFETY_RULES } from './rules/irrigation-rules.ts';
import { resolveCropRule } from './rules/crop-rules.ts';
import { resolveSoilRule } from './rules/soil-rules.ts';
import { validateEngineInputs } from './irrigation-engine.validation.ts';
import { evaluateSoilMoisture } from './algorithms/soil-moisture.algorithm.ts';
import { evaluateCropStage } from './algorithms/crop-stage.algorithm.ts';
import { evaluateRainfallAdjustment } from './algorithms/rainfall.algorithm.ts';
import { evaluateCropWaterRequirement } from './algorithms/water-requirement.algorithm.ts';
import { evaluateIrrigationPriority } from './algorithms/irrigation-priority.algorithm.ts';
import { evaluateLocationTariffAndCost } from './algorithms/tariff-cost.algorithm.ts';
import { evaluateFeasiblePumpSlot } from './algorithms/pump-scheduling.algorithm.ts';

function buildId(plotId: string, nowIso: string): string {
  const cleanPlot = plotId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'plot';
  const compactTime = nowIso.replace(/[^0-9]/g, '').slice(-8);
  return `rec_${cleanPlot}_${compactTime}`;
}

/**
 * Deterministic, pure Rule-Based Irrigation Decision Engine.
 * Zero LLM calls, zero ML inference, reproducible calculations only.
 */
export function evaluateIrrigationRecommendation(
  input: IrrigationEngineInput
): RuleBasedRecommendation {
  const nowIso = input.currentDateIso || new Date().toISOString();
  const warnings: string[] = [];
  const reasonCodes: ReasonCode[] = [];

  const validation = validateEngineInputs(input);
  warnings.push(...validation.warnings);
  reasonCodes.push(...validation.reasonCodes);

  const cropRule = resolveCropRule(input.cropId, input.cropName);
  const soilRule = resolveSoilRule(input.soilType);

  if (!cropRule) {
    reasonCodes.push('MISSING_CROP_CONFIGURATION');
    warnings.push(
      `No verified agronomic rule found for crop "${input.cropName || input.cropId || 'unknown'}". Expert configuration required.`
    );
  }
  if (!soilRule) {
    reasonCodes.push('MISSING_SOIL_CONFIGURATION');
    warnings.push(
      `No verified soil retention parameters found for soil "${input.soilType || 'unknown'}".`
    );
  }

  // Missing agronomic configuration -> strictly refuse to invent agricultural numbers
  if (!cropRule || !soilRule || !validation.isValid) {
    return {
      recommendationId: buildId(input.plotId, nowIso),
      plotId: input.plotId,
      farmerId: input.farmerId,
      decision: !cropRule || !soilRule ? 'INSUFFICIENT_AGRONOMIC_DATA' : 'INSUFFICIENT_DATA',
      priority: 'LOW',
      priorityScore: 0,
      estimatedWaterRequirementM3: null,
      estimatedWaterRequirementLitres: null,
      netRequirementMm: null,
      grossRequirementMm: null,
      actualMeasuredDeliveryM3: null,
      recommendedTime: null,
      reasonCodes: Array.from(new Set(reasonCodes)),
      warnings,
      dataQualitySufficient: false,
      isVerifiedAgronomicRule: Boolean(cropRule?.approvalStatus === 'approved' && soilRule?.approvalStatus === 'approved'),
      advisoryOnly: true,
      requiresAuthorityApproval: true,
      ruleVersion: IRRIGATION_ENGINE_RULE_VERSION,
      confidenceStatus: 'INSUFFICIENT_DATA',
      costEstimate: null,
      inputSnapshot: { ...input },
      calculationDetails: {},
      generatedAt: nowIso,
    };
  }

  // Evaluate crop growth stage
  const stageEval = evaluateCropStage(
    cropRule,
    input.sowingDate,
    nowIso,
    input.lastIrrigationAtIso
  );
  if (stageEval.isMaturityNoWaterStage) {
    reasonCodes.push('NO_IRRIGATION_MATURITY_STAGE');
  } else if (stageEval.isCriticalStage) {
    reasonCodes.push('CRITICAL_CROP_STAGE');
  } else {
    reasonCodes.push('NORMAL_CROP_STAGE');
  }

  if (!stageEval.minIntervalSatisfied) {
    reasonCodes.push('MIN_INTERVAL_NOT_ELAPSED');
  }
  if (stageEval.maxIntervalExceeded) {
    reasonCodes.push('MAX_INTERVAL_EXCEEDED');
  }

  const isVerifiedAgronomicRule =
    cropRule.approvalStatus === 'approved' && soilRule.approvalStatus === 'approved';
  if (!isVerifiedAgronomicRule) {
    warnings.push(
      `Soil parameters (${soilRule.soilType}) are provisional (${soilRule.approvalStatus}); review with OUAT/DoWR expert before autonomous use.`
    );
  }

  // Maturity stage requires zero irrigation regardless of sensor
  if (stageEval.isMaturityNoWaterStage) {
    return {
      recommendationId: buildId(input.plotId, nowIso),
      plotId: input.plotId,
      farmerId: input.farmerId,
      decision: 'NO_IRRIGATION_REQUIRED',
      priority: 'LOW',
      priorityScore: 5,
      estimatedWaterRequirementM3: 0,
      estimatedWaterRequirementLitres: 0,
      netRequirementMm: 0,
      grossRequirementMm: 0,
      actualMeasuredDeliveryM3: null,
      recommendedTime: null,
      reasonCodes: Array.from(new Set(reasonCodes)),
      warnings,
      dataQualitySufficient: validation.sensorStatus === 'valid',
      isVerifiedAgronomicRule,
      advisoryOnly: true,
      requiresAuthorityApproval: true,
      ruleVersion: IRRIGATION_ENGINE_RULE_VERSION,
      confidenceStatus:
        validation.sensorStatus === 'valid' ? 'SUFFICIENT_DATA' : 'PARTIAL_DATA_WARNING',
      costEstimate: evaluateLocationTariffAndCost({
        district: input.district,
        plotAreaAcres: input.plotAreaAcres,
        cropRule,
        grossRequirementM3: 0,
        isMegaLiftScheme: input.isMegaLiftScheme,
      }),
      inputSnapshot: { ...input },
      calculationDetails: { cropStage: { ...stageEval } },
      generatedAt: nowIso,
    };
  }

  // Validate live sensor requirement for operational irrigation trigger
  if (validation.sensorStatus !== 'valid') {
    const reqFallback = evaluateCropWaterRequirement({
      plotAreaAcres: input.plotAreaAcres,
      cropRule,
      stage: stageEval.stage,
      et0MmPerDay: input.et0MmPerDay,
      effectiveRainfallMm: 0,
    });
    const costPreview = evaluateLocationTariffAndCost({
      district: input.district,
      plotAreaAcres: input.plotAreaAcres,
      cropRule,
      grossRequirementM3: reqFallback.grossRequirementM3,
      isMegaLiftScheme: input.isMegaLiftScheme,
      pump: input.pumps?.[0] || null,
    });

    return {
      recommendationId: buildId(input.plotId, nowIso),
      plotId: input.plotId,
      farmerId: input.farmerId,
      decision: stageEval.isCriticalStage ? 'MANUAL_REVIEW' : 'INSUFFICIENT_DATA',
      priority: stageEval.isCriticalStage ? 'HIGH' : 'LOW',
      priorityScore: stageEval.isCriticalStage ? 60 : 20,
      estimatedWaterRequirementM3: null, // Safety: do not issue blind water command when sensor invalid/stale/missing
      estimatedWaterRequirementLitres: null,
      netRequirementMm: null,
      grossRequirementMm: null,
      actualMeasuredDeliveryM3: null,
      recommendedTime: null,
      reasonCodes: Array.from(new Set(reasonCodes)),
      warnings,
      dataQualitySufficient: false,
      isVerifiedAgronomicRule,
      advisoryOnly: true,
      requiresAuthorityApproval: true,
      ruleVersion: IRRIGATION_ENGINE_RULE_VERSION,
      confidenceStatus: 'INSUFFICIENT_DATA',
      costEstimate: costPreview,
      inputSnapshot: { ...input },
      calculationDetails: {
        cropStage: { ...stageEval },
        tariff: costPreview,
      },
      generatedAt: nowIso,
    };
  }

  // Evaluate Soil Moisture using RAW = (FC - PWP) * MAD & Depletion = FC - Current
  const soilEval = evaluateSoilMoisture(soilRule, input.soilMoisturePercent as number);
  if (soilEval.thresholdReached) {
    reasonCodes.push('SOIL_MOISTURE_BELOW_THRESHOLD');
  } else {
    reasonCodes.push('SOIL_MOISTURE_ADEQUATE');
  }

  // Evaluate Rainfall Adjustment
  const rainEval = evaluateRainfallAdjustment({
    recentRainfallMm: input.recentRainfallMm,
    forecastRainfall24hMm: input.forecastRainfall24hMm,
    forecastPrecipitationProbPct: input.forecastPrecipitationProbPct,
    soilRule,
    stage: stageEval.stage,
    soilThresholdReached: soilEval.thresholdReached,
  });

  if (rainEval.blockedByCriticalStageSafety) {
    reasonCodes.push('CRITICAL_STAGE_RAIN_OVERRIDE_GUARD');
  } else if (rainEval.sufficientToDefer) {
    reasonCodes.push('SUFFICIENT_EFFECTIVE_RAINFALL');
  } else {
    reasonCodes.push('INSUFFICIENT_EFFECTIVE_RAINFALL');
  }

  if (input.et0MmPerDay === null || input.et0MmPerDay === undefined) {
    reasonCodes.push('MISSING_ET0_USING_STAGE_DEPTH');
    warnings.push('Reference ET0 unavailable; falling back to crop-stage target water depth.');
  }

  // Compute Water Requirement
  const waterEval = evaluateCropWaterRequirement({
    plotAreaAcres: input.plotAreaAcres,
    cropRule,
    stage: stageEval.stage,
    et0MmPerDay: input.et0MmPerDay,
    effectiveRainfallMm: rainEval.effectiveRainfallMm,
    soilDepletionPct: soilEval.depletionPct,
  });

  // Compute Location Tariff & Cost (OERC FY 2026-27 + DoWR Water Rate)
  const primaryPump =
    input.pumps?.find((p) => p.status === 'idle' || p.status === 'running') ||
    input.pumps?.[0] ||
    null;

  const costEstimate = evaluateLocationTariffAndCost({
    district: input.district,
    plotAreaAcres: input.plotAreaAcres,
    cropRule,
    grossRequirementM3: waterEval.grossRequirementM3,
    pump: primaryPump,
    isMegaLiftScheme: input.isMegaLiftScheme,
    currentHour: new Date(nowIso).getHours(),
  });
  reasonCodes.push('LOW_FLAT_AGRI_TARIFF_APPLIED');

  // Determine Feasible Pump Slot (non-overlapping & supply/availability checked)
  const waterAvailable =
    input.availableWaterLitres === null ||
    input.availableWaterLitres === undefined ||
    input.availableWaterLitres >= waterEval.estimatedWaterDeliveryLitres;

  const schedEval = evaluateFeasiblePumpSlot({
    grossRequirementLitres: waterEval.estimatedWaterDeliveryLitres,
    pumps: input.pumps,
    existingSchedules: input.existingSchedules,
    availableWaterLitres: input.availableWaterLitres,
    electricityAvailable: input.electricityAvailable,
    schemeOperatingHours: input.schemeOperatingHours,
    preferredSolarHours: { startHour: 8, endHour: 16 },
    referenceDateIso: nowIso,
  });

  if (soilEval.thresholdReached) {
    reasonCodes.push(...schedEval.reasonCodes);
    if (!schedEval.feasible && (input.pumps?.length || 0) > 0) {
      warnings.push(schedEval.notes);
    }
  }

  // Compute Priority Score
  const priorityResult = evaluateIrrigationPriority({
    deficitRatio: soilEval.deficitRatio,
    isCriticalStage: stageEval.isCriticalStage,
    waterSensitivity: stageEval.stage.waterSensitivity,
    maxIntervalExceeded: stageEval.maxIntervalExceeded,
    sufficientEffectiveRain: rainEval.sufficientToDefer,
    waterAvailable,
    farmerUrgency: input.farmerUrgency,
  });

  // Final Deterministic Decision Matrix
  let decision: DecisionStatus = 'NO_IRRIGATION_REQUIRED';
  let recommendedTime: string | null = costEstimate.recommendedOperatingWindow;

  if (!soilEval.thresholdReached) {
    decision = 'NO_IRRIGATION_REQUIRED';
    recommendedTime = null;
  } else if (!stageEval.minIntervalSatisfied && !stageEval.isCriticalStage) {
    decision = 'POSTPONE_AND_RECHECK';
    recommendedTime = null;
  } else if (rainEval.sufficientToDefer && !rainEval.blockedByCriticalStageSafety) {
    decision = 'POSTPONE_AND_RECHECK';
    recommendedTime = null;
  } else if (
    schedEval.reasonCodes.includes('PUMP_UNAVAILABLE') ||
    schedEval.reasonCodes.includes('WATER_SUPPLY_INSUFFICIENT') ||
    schedEval.reasonCodes.includes('PUMP_SCHEDULE_CONFLICT')
  ) {
    decision = 'MANUAL_REVIEW';
    recommendedTime = schedEval.recommendedStartIso;
  } else {
    decision = 'IRRIGATION_REQUIRED';
    recommendedTime = schedEval.recommendedStartIso || costEstimate.recommendedOperatingWindow;
  }

  reasonCodes.push('ADVISORY_ONLY_REQUIRES_APPROVAL');

  const confidenceStatus: ConfidenceStatus =
    input.et0MmPerDay !== null &&
    input.et0MmPerDay !== undefined &&
    input.forecastRainfall24hMm !== null &&
    input.forecastRainfall24hMm !== undefined
      ? 'SUFFICIENT_DATA'
      : 'PARTIAL_DATA_WARNING';

  return {
    recommendationId: buildId(input.plotId, nowIso),
    plotId: input.plotId,
    farmerId: input.farmerId,
    decision,
    priority: priorityResult.priority,
    priorityScore: priorityResult.score,
    estimatedWaterRequirementM3:
      decision === 'NO_IRRIGATION_REQUIRED' ? 0 : waterEval.grossRequirementM3,
    estimatedWaterRequirementLitres:
      decision === 'NO_IRRIGATION_REQUIRED' ? 0 : waterEval.estimatedWaterDeliveryLitres,
    netRequirementMm: waterEval.netRequirementMm,
    grossRequirementMm: waterEval.grossRequirementMm,
    actualMeasuredDeliveryM3: waterEval.actualMeasuredDeliveryM3,
    recommendedTime,
    reasonCodes: Array.from(new Set(reasonCodes)),
    warnings,
    dataQualitySufficient: true,
    isVerifiedAgronomicRule,
    advisoryOnly: true,
    requiresAuthorityApproval: true,
    ruleVersion: IRRIGATION_ENGINE_RULE_VERSION,
    confidenceStatus,
    costEstimate,
    inputSnapshot: {
      farmerId: input.farmerId,
      plotId: input.plotId,
      district: input.district,
      soilType: input.soilType,
      cropId: cropRule.cropId,
      soilMoisturePercent: input.soilMoisturePercent,
      soilMoistureRecordedAtIso: input.soilMoistureRecordedAtIso ?? null,
      et0MmPerDay: input.et0MmPerDay ?? null,
      forecastRainfall24hMm: input.forecastRainfall24hMm ?? null,
    },
    calculationDetails: {
      soil: { ...soilEval },
      cropStage: {
        stageName: stageEval.stage.stageName,
        daysSinceSowing: stageEval.daysSinceSowing,
        isCriticalStage: stageEval.isCriticalStage,
        kc: stageEval.stage.kc,
        minIntervalDays: stageEval.stage.minIntervalDays,
        maxIntervalDays: stageEval.stage.maxIntervalDays,
      },
      rainfall: { ...rainEval },
      waterRequirement: { ...waterEval },
      priority: { ...priorityResult },
      scheduling: { ...schedEval },
      tariff: costEstimate,
    },
    generatedAt: nowIso,
  };
}
