import type { CropRule, CropStageRule } from '../irrigation-engine.types.ts';
import { IRRIGATION_SAFETY_RULES } from '../rules/irrigation-rules.ts';

export interface WaterRequirementEvaluation {
  plotAreaHectares: number;
  et0UsedMmPerDay: number | null;
  etcMmPerDay: number | null;
  netRequirementMm: number;
  grossRequirementMm: number;
  netRequirementM3: number;
  grossRequirementM3: number;
  estimatedWaterDeliveryLitres: number;
  actualMeasuredDeliveryM3: number | null;
  methodUsed: 'ET0_KC_MINUS_RAINFALL' | 'PADDY_PONDING_DEPTH' | 'STAGE_TARGET_DEPTH_FALLBACK';
}

export function evaluateCropWaterRequirement(params: {
  plotAreaAcres: number;
  cropRule: CropRule;
  stage: CropStageRule;
  et0MmPerDay?: number | null;
  effectiveRainfallMm: number;
  soilDepletionPct?: number | null;
}): WaterRequirementEvaluation {
  const plotAreaHectares = Number(
    (params.plotAreaAcres * IRRIGATION_SAFETY_RULES.acresToHectaresFactor).toFixed(4)
  );

  let netMm = 0;
  let etcMmPerDay: number | null = null;
  let methodUsed: WaterRequirementEvaluation['methodUsed'] = 'STAGE_TARGET_DEPTH_FALLBACK';

  if (params.stage.targetDepthMm <= 0) {
    netMm = 0;
  } else if (params.cropRule.isPaddySystem && params.stage.pondingTargetMm !== undefined) {
    // Wetland paddy water balance accounts for standing water / ponding target minus effective rain
    const dailyEvapCrop =
      params.et0MmPerDay !== null && params.et0MmPerDay !== undefined
        ? params.et0MmPerDay * params.stage.kc
        : 0;
    etcMmPerDay = params.et0MmPerDay ? Number(dailyEvapCrop.toFixed(2)) : null;
    netMm = Math.max(0, Number((params.stage.pondingTargetMm + dailyEvapCrop - params.effectiveRainfallMm).toFixed(2)));
    methodUsed = 'PADDY_PONDING_DEPTH';
  } else if (params.et0MmPerDay !== null && params.et0MmPerDay !== undefined && params.et0MmPerDay >= 0) {
    // ETc = ET0 * Kc over standard stage interval window (capped safely by stage target depth)
    etcMmPerDay = Number((params.et0MmPerDay * params.stage.kc).toFixed(2));
    const periodEtc = etcMmPerDay * Math.max(1, params.stage.minIntervalDays);
    const boundedNeed = Math.max(periodEtc, params.stage.targetDepthMm * 0.65);
    netMm = Math.max(0, Number((boundedNeed - params.effectiveRainfallMm).toFixed(2)));
    methodUsed = 'ET0_KC_MINUS_RAINFALL';
  } else {
    netMm = Math.max(0, Number((params.stage.targetDepthMm - params.effectiveRainfallMm).toFixed(2)));
    methodUsed = 'STAGE_TARGET_DEPTH_FALLBACK';
  }

  const eff = Math.max(0.4, Math.min(1, params.cropRule.applicationEfficiency));
  const grossMm = Number((netMm / eff).toFixed(2));

  // 1 mm of water over 1 hectare = 10 cubic metres
  const netM3 = Number((netMm * plotAreaHectares * IRRIGATION_SAFETY_RULES.mmPerHectareToM3).toFixed(2));
  const grossM3 = Number((grossMm * plotAreaHectares * IRRIGATION_SAFETY_RULES.mmPerHectareToM3).toFixed(2));

  return {
    plotAreaHectares,
    et0UsedMmPerDay: params.et0MmPerDay ?? null,
    etcMmPerDay,
    netRequirementMm: netMm,
    grossRequirementMm: grossMm,
    netRequirementM3: netM3,
    grossRequirementM3: grossM3,
    estimatedWaterDeliveryLitres: Math.round(grossM3 * 1000),
    actualMeasuredDeliveryM3: null, // Only populated from verified inline flow-meter readings
    methodUsed,
  };
}
