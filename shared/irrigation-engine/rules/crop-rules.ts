import type { CropRule } from '../irrigation-engine.types.ts';

/**
 * Versioned Odisha Crop Rules with Official DoWR Gazette Water Rates (Tables 10.3 & 10.4).
 * Only listed crops with verified definitions are evaluated; missing crops return
 * INSUFFICIENT_AGRONOMIC_DATA instead of inventing agronomic values.
 */
export const CROP_RULES: CropRule[] = [
  {
    cropId: 'paddy_kharif',
    cropName: 'Paddy (Kharif / Sarada Dhan)',
    aliases: ['paddy', 'rice', 'sarada dhan', 'paddy_kharif', 'ଧାନ'],
    season: 'Kharif',
    isPaddySystem: true,
    applicationEfficiency: 0.7,
    dowrWaterRateInrPerHaYr: 250, // Table 10.3 Class 1 Kharif Compulsory Basic Water Rate (28" supply)
    dowrRateReference: 'GoO DoWR Annual Report Table 10.3 (Gazette No. 494 dt. 5.4.2002)',
    source: 'Odisha Crop Calendar / FAO-56 Paddy / DoWR Gazette No. 494',
    approvalStatus: 'approved',
    effectiveDate: '2026-04-01',
    version: '1.0.0',
    lastUpdatedBy: 'SYNJAL Agronomy Config',
    stages: [
      {
        stageName: 'Nursery & Seedling',
        startDay: 1,
        endDay: 25,
        kc: 1.1,
        isCriticalStage: false,
        waterSensitivity: 'moderate',
        targetDepthMm: 40,
        pondingTargetMm: 25,
        minIntervalDays: 2,
        maxIntervalDays: 6,
        allowRainPostponement: true,
      },
      {
        stageName: 'Transplanting & Tillering',
        startDay: 26,
        endDay: 55,
        kc: 1.25,
        isCriticalStage: true,
        waterSensitivity: 'high',
        targetDepthMm: 50,
        pondingTargetMm: 35,
        minIntervalDays: 2,
        maxIntervalDays: 5,
        allowRainPostponement: false,
      },
      {
        stageName: 'Panicle Initiation & Flowering',
        startDay: 56,
        endDay: 95,
        kc: 1.35,
        isCriticalStage: true,
        waterSensitivity: 'critical',
        targetDepthMm: 65,
        pondingTargetMm: 50,
        minIntervalDays: 2,
        maxIntervalDays: 4,
        allowRainPostponement: false,
      },
      {
        stageName: 'Grain Filling (Milking & Dough)',
        startDay: 96,
        endDay: 120,
        kc: 1.0,
        isCriticalStage: false,
        waterSensitivity: 'moderate',
        targetDepthMm: 35,
        pondingTargetMm: 20,
        minIntervalDays: 3,
        maxIntervalDays: 7,
        allowRainPostponement: true,
      },
      {
        stageName: 'Ripening & Harvesting',
        startDay: 121,
        endDay: 150,
        kc: 0.7,
        isCriticalStage: false,
        waterSensitivity: 'low',
        targetDepthMm: 0,
        pondingTargetMm: 0,
        minIntervalDays: 14,
        maxIntervalDays: 30,
        allowRainPostponement: true,
      },
    ],
  },
  {
    cropId: 'green_gram_rabi',
    cropName: 'Green Gram / Moong (Rabi)',
    aliases: ['green gram', 'moong', 'mung', 'green_gram_rabi', 'ମୁଗ'],
    season: 'Rabi',
    isPaddySystem: false,
    applicationEfficiency: 0.75,
    dowrWaterRateInrPerHaYr: 28, // Table 10.4 Sl. 8 Mung = ₹28/ha/yr
    dowrRateReference: 'GoO DoWR Annual Report Table 10.4 Sl. 8 (Gazette No. 494 dt. 5.4.2002)',
    source: 'Odisha Rabi Pulse Calendar / DoWR Table 10.4',
    approvalStatus: 'approved',
    effectiveDate: '2026-04-01',
    version: '1.0.0',
    lastUpdatedBy: 'SYNJAL Agronomy Config',
    stages: [
      {
        stageName: 'Vegetative Growth',
        startDay: 1,
        endDay: 20,
        kc: 0.5,
        isCriticalStage: false,
        waterSensitivity: 'low',
        targetDepthMm: 25,
        minIntervalDays: 6,
        maxIntervalDays: 14,
        allowRainPostponement: true,
      },
      {
        stageName: 'Pre-flowering & Pod Formation',
        startDay: 21,
        endDay: 48,
        kc: 1.05,
        isCriticalStage: true,
        waterSensitivity: 'high',
        targetDepthMm: 45,
        minIntervalDays: 5,
        maxIntervalDays: 10,
        allowRainPostponement: false,
      },
      {
        stageName: 'Pod Maturation',
        startDay: 49,
        endDay: 85,
        kc: 0.6,
        isCriticalStage: false,
        waterSensitivity: 'low',
        targetDepthMm: 0,
        minIntervalDays: 14,
        maxIntervalDays: 30,
        allowRainPostponement: true,
      },
    ],
  },
  {
    cropId: 'mustard_rabi',
    cropName: 'Mustard / Rai (Rabi)',
    aliases: ['mustard', 'rai', 'mustard_rabi', 'ସୋରିଷ'],
    season: 'Rabi',
    isPaddySystem: false,
    applicationEfficiency: 0.75,
    dowrWaterRateInrPerHaYr: 60, // Table 10.4 Sl. 23 Mustard = ₹60/ha/yr
    dowrRateReference: 'GoO DoWR Annual Report Table 10.4 Sl. 23 (Gazette No. 494 dt. 5.4.2002)',
    source: 'Odisha Rabi Oilseed Calendar / DoWR Table 10.4',
    approvalStatus: 'approved',
    effectiveDate: '2026-04-01',
    version: '1.0.0',
    lastUpdatedBy: 'SYNJAL Agronomy Config',
    stages: [
      {
        stageName: 'Rosette & Early Branching',
        startDay: 1,
        endDay: 28,
        kc: 0.65,
        isCriticalStage: false,
        waterSensitivity: 'moderate',
        targetDepthMm: 35,
        minIntervalDays: 7,
        maxIntervalDays: 18,
        allowRainPostponement: true,
      },
      {
        stageName: 'Siliqua (Pod) Development',
        startDay: 29,
        endDay: 60,
        kc: 1.1,
        isCriticalStage: true,
        waterSensitivity: 'high',
        targetDepthMm: 45,
        minIntervalDays: 6,
        maxIntervalDays: 14,
        allowRainPostponement: false,
      },
      {
        stageName: 'Maturity',
        startDay: 61,
        endDay: 95,
        kc: 0.5,
        isCriticalStage: false,
        waterSensitivity: 'low',
        targetDepthMm: 0,
        minIntervalDays: 14,
        maxIntervalDays: 30,
        allowRainPostponement: true,
      },
    ],
  },
];

export function resolveCropRule(cropId?: string | null, cropName?: string | null): CropRule | null {
  const keys = [cropId, cropName]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().toLowerCase());

  if (keys.length === 0) return null;

  for (const key of keys) {
    const exact = CROP_RULES.find(
      (r) =>
        r.cropId.toLowerCase() === key ||
        r.cropName.toLowerCase() === key ||
        r.aliases.some((a) => a.toLowerCase() === key || key.includes(a.toLowerCase()))
    );
    if (exact) return exact;
  }

  return null;
}
