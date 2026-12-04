/**
 * Deterministic Smart Advisor Notification Engine
 * Enforces thresholds, per-condition cooldowns, user opt-in preferences,
 * and strict guards against missing, stale, or simulated telemetry.
 */

import type { RuleBasedRecommendation } from '../irrigation-engine.types.ts';
import type { WaterLossEvaluation } from '../water-efficiency/water-loss.algorithm.ts';
import type { EnergyAnalyticsEvaluation } from '../energy-analytics/energy-analytics.algorithm.ts';

export type AdvisorNotificationCondition =
  | 'IRRIGATION_REQUIRED'
  | 'RAINFALL_REDUCES_NEED'
  | 'WATER_DELIVERY_DIFFERENCE'
  | 'HIGH_PUMP_ENERGY';

export interface AdvisorNotificationPreferences {
  paused: boolean;
  cooldownMinutes: number;
  enabledConditions: Record<AdvisorNotificationCondition, boolean>;
}

export const DEFAULT_ADVISOR_NOTIFICATION_PREFS: AdvisorNotificationPreferences = {
  paused: false,
  cooldownMinutes: 120,
  enabledConditions: {
    IRRIGATION_REQUIRED: true,
    RAINFALL_REDUCES_NEED: true,
    WATER_DELIVERY_DIFFERENCE: true,
    HIGH_PUMP_ENERGY: true,
  },
};

export interface ExistingNotificationRecord {
  id: string;
  createdAt: string;
}

export interface AdvisorNotificationCandidate {
  id: string;
  condition: AdvisorNotificationCondition;
  type: 'info' | 'warning' | 'alert';
  title: string;
  odiaTitle: string;
  message: string;
  odiaMessage: string;
  createdAt: string;
}

const CONDITION_ID_PREFIX: Record<AdvisorNotificationCondition, string> = {
  IRRIGATION_REQUIRED: 'notif_adv_irrigate_',
  RAINFALL_REDUCES_NEED: 'notif_adv_rain_',
  WATER_DELIVERY_DIFFERENCE: 'notif_adv_wloss_',
  HIGH_PUMP_ENERGY: 'notif_adv_energy_',
};

function isInsideCooldown(
  condition: AdvisorNotificationCondition,
  nowMs: number,
  cooldownMinutes: number,
  existing: ExistingNotificationRecord[]
): boolean {
  const prefix = CONDITION_ID_PREFIX[condition];
  const windowMs = Math.max(5, cooldownMinutes) * 60 * 1000;
  return existing.some((n) => {
    const matchesCondition =
      n.id.startsWith(prefix) ||
      (condition === 'IRRIGATION_REQUIRED' && n.id.startsWith('notif_dry_'));
    if (!matchesCondition) return false;
    const t = Date.parse(n.createdAt);
    return Number.isFinite(t) && nowMs - t < windowMs;
  });
}

export function evaluateSmartAdvisorNotifications(params: {
  recommendation: RuleBasedRecommendation;
  waterLoss?: WaterLossEvaluation | null;
  energyAnalytics?: EnergyAnalyticsEvaluation | null;
  sensorLiveAndFresh: boolean;
  weatherLive: boolean;
  soilMoisturePercent?: number | null;
  cropName?: string;
  preferences?: AdvisorNotificationPreferences;
  existingNotifications?: ExistingNotificationRecord[];
  nowIso?: string;
  waterLossAlertThresholdPct?: number;
  highEnergyAlertThresholdPct?: number;
}): AdvisorNotificationCandidate[] {
  const prefs = params.preferences || DEFAULT_ADVISOR_NOTIFICATION_PREFS;
  if (prefs.paused) return [];

  const nowIso = params.nowIso || new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const existing = params.existingNotifications || [];
  const emitted: AdvisorNotificationCandidate[] = [];
  const rec = params.recommendation;
  const bucket = Math.floor(nowMs / 60000);

  // 1. Irrigation required (strictly requires live & fresh non-fabricated sensor data)
  if (
    prefs.enabledConditions.IRRIGATION_REQUIRED &&
    params.sensorLiveAndFresh &&
    rec.dataQualitySufficient &&
    (rec.decision === 'IRRIGATION_REQUIRED' ||
      (typeof params.soilMoisturePercent === 'number' &&
        params.soilMoisturePercent >= 0 &&
        params.soilMoisturePercent <= 100 &&
        params.soilMoisturePercent < 30)) &&
    !isInsideCooldown('IRRIGATION_REQUIRED', nowMs, prefs.cooldownMinutes, existing)
  ) {
    const mStr =
      typeof params.soilMoisturePercent === 'number'
        ? `${params.soilMoisturePercent.toFixed(0)}%`
        : 'below threshold';
    const volText =
      rec.estimatedWaterRequirementM3 !== null
        ? ` Est. water: ${rec.estimatedWaterRequirementM3} m³.`
        : '';
    const costText = rec.costEstimate
      ? ` Est. ${rec.costEstimate.discom} power cost: ₹${rec.costEstimate.estimatedElectricityCostInr}.`
      : '';
    emitted.push({
      id: `${CONDITION_ID_PREFIX.IRRIGATION_REQUIRED}${bucket}`,
      condition: 'IRRIGATION_REQUIRED',
      type: 'warning',
      title: `Irrigation Advisory (${mStr} Moisture)`,
      odiaTitle: `ଜଳସେଚନ ପରାମର୍ଶ (${mStr} ଆର୍ଦ୍ରତା)`,
      message: `Irrigation may be required for ${params.cropName || 'your crop'} (${mStr} live soil moisture).${volText}${costText} Submit a request for scheme approval.`,
      odiaMessage: `ଆପଣଙ୍କ ${params.cropName || 'ଫସଲ'} ପାଇଁ ଜଳସେଚନ ଆବଶ୍ୟକ ହୋଇପାରେ (${mStr} ମାଟି ଆର୍ଦ୍ରତା)। ଦୟାକରି ଆବେଦନ କରନ୍ତୁ।`,
      createdAt: nowIso,
    });
  }

  // 2. Rainfall may reduce the need for irrigation (strictly requires live weather)
  if (
    prefs.enabledConditions.RAINFALL_REDUCES_NEED &&
    params.weatherLive &&
    rec.decision === 'POSTPONE_AND_RECHECK' &&
    rec.reasonCodes.includes('SUFFICIENT_EFFECTIVE_RAINFALL') &&
    !isInsideCooldown('RAINFALL_REDUCES_NEED', nowMs, prefs.cooldownMinutes, existing)
  ) {
    const effRain = (rec.calculationDetails?.rainfall as { effectiveRainfallMm?: number } | undefined)
      ?.effectiveRainfallMm;
    emitted.push({
      id: `${CONDITION_ID_PREFIX.RAINFALL_REDUCES_NEED}${bucket}`,
      condition: 'RAINFALL_REDUCES_NEED',
      type: 'info',
      title: 'Rainfall May Reduce Irrigation Need',
      odiaTitle: 'ବର୍ଷା ଯୋଗୁଁ ଜଳସେଚନ କମ୍ ଆବଶ୍ୟକ',
      message: `Live Open-Meteo rainfall (${effRain ?? '--'} mm effective) helps cover crop moisture demand. Postpone pumping and recheck soil moisture.`,
      odiaMessage: `ଲାଇଭ୍ ବର୍ଷା (${effRain ?? '--'} ମିମି) ଥିବାରୁ ବର୍ତ୍ତମାନ ଜଳସେଚନ ସ୍ଥଗିତ ରଖି ମାଟି ଆର୍ଦ୍ରତା ପୁନଃ ଯାଞ୍ଚ କରନ୍ତୁ।`,
      createdAt: nowIso,
    });
  }

  // 3. Unusual water delivery difference (real, non-simulated meters only)
  const wl = params.waterLoss;
  const lossLimit = params.waterLossAlertThresholdPct ?? 18;
  if (
    prefs.enabledConditions.WATER_DELIVERY_DIFFERENCE &&
    wl &&
    wl.status === 'MONITORING_ACTIVE' &&
    !wl.isSimulated &&
    wl.measurementStatus === 'measured' &&
    wl.lossPercentage !== null &&
    wl.lossPercentage >= lossLimit &&
    !isInsideCooldown('WATER_DELIVERY_DIFFERENCE', nowMs, prefs.cooldownMinutes, existing)
  ) {
    emitted.push({
      id: `${CONDITION_ID_PREFIX.WATER_DELIVERY_DIFFERENCE}${bucket}`,
      condition: 'WATER_DELIVERY_DIFFERENCE',
      type: 'warning',
      title: `Unusual Water Delivery Difference (${wl.lossPercentage}%)`,
      odiaTitle: `ଜଳ ଯୋଗାଣରେ ପାର୍ଥକ୍ୟ (${wl.lossPercentage}%)`,
      message: `${wl.schemeName} recorded a ${wl.lossPercentage}% difference between pumped and delivered water. Review outlets or meter sync.`,
      odiaMessage: `${wl.schemeName} ରେ ଉତ୍ତୋଳନ ଓ ଯୋଗାଣ ମଧ୍ୟରେ ${wl.lossPercentage}% ପାର୍ଥକ୍ୟ ଦେଖାଯାଇଛି।`,
      createdAt: nowIso,
    });
  }

  // 4. Pump energy usage unusually high (measured, non-simulated meters only)
  const ea = params.energyAnalytics;
  const energyLimit = params.highEnergyAlertThresholdPct ?? 20;
  if (
    prefs.enabledConditions.HIGH_PUMP_ENERGY &&
    ea &&
    ea.dataBasis === 'measured' &&
    !ea.isSimulated &&
    ea.energyDeviationPct !== null &&
    ea.energyDeviationPct >= energyLimit &&
    !isInsideCooldown('HIGH_PUMP_ENERGY', nowMs, prefs.cooldownMinutes, existing)
  ) {
    emitted.push({
      id: `${CONDITION_ID_PREFIX.HIGH_PUMP_ENERGY}${bucket}`,
      condition: 'HIGH_PUMP_ENERGY',
      type: 'alert',
      title: `Pump Energy Usage +${ea.energyDeviationPct}% Above Baseline`,
      odiaTitle: `ପମ୍ପ ବିଦ୍ୟୁତ ବ୍ୟବହାର +${ea.energyDeviationPct}% ଅଧିକ`,
      message: `Measured pump energy intensity (${ea.energyIntensityKwhPer1000L} kWh/1,000L) exceeded baseline by ${ea.energyDeviationPct}%.`,
      odiaMessage: `ପମ୍ପ ବିଦ୍ୟୁତ ଖର୍ଚ୍ଚ ହାର ବେସଲାଇନ୍ ଠାରୁ ${ea.energyDeviationPct}% ଅଧିକ ହୋଇଛି।`,
      createdAt: nowIso,
    });
  }

  return emitted;
}
