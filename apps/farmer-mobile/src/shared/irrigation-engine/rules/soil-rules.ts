import type { SoilRule } from '../irrigation-engine.types.ts';

/**
 * Versioned Soil Water-Holding Parameters for Odisha Agro-Climatic Zones.
 * NOTE: Marked provisional_expert_review where calibrated against mobile YL-69 sensor % scale
 * until site-specific tensiometer/gravimetric validation is approved by OUAT / DoWR experts.
 */
export const SOIL_RULES: SoilRule[] = [
  {
    soilType: 'Clay loam',
    aliases: ['clay loam', 'clayey', 'heavy soil', 'ମଟିକାଦୁଅ'],
    fieldCapacityPct: 45,
    permanentWiltingPointPct: 18,
    managementAllowedDepletion: 0.5, // RAW = (45 - 18) * 0.5 = 13.5 => trigger <= 31.5%
    drainageClass: 'moderate',
    effectiveRainfallFactor: 0.78,
    source: 'FAO-56 / OUAT Odisha Soil Reference (Provisional Sensor Calibration)',
    approvalStatus: 'provisional_expert_review',
    effectiveDate: '2026-04-01',
    version: '1.0.0',
    lastUpdatedBy: 'SYNJAL Agronomy Config',
  },
  {
    soilType: 'Alluvial Loam',
    aliases: ['alluvial loam', 'alluvial', 'deltaic alluvial', 'ପଟୁ ମାଟି'],
    fieldCapacityPct: 40,
    permanentWiltingPointPct: 15,
    managementAllowedDepletion: 0.45, // RAW = 11.25 => trigger <= 28.75%
    drainageClass: 'well',
    effectiveRainfallFactor: 0.72,
    source: 'FAO-56 / Mahanadi Delta Alluvial Calibration',
    approvalStatus: 'provisional_expert_review',
    effectiveDate: '2026-04-01',
    version: '1.0.0',
    lastUpdatedBy: 'SYNJAL Agronomy Config',
  },
  {
    soilType: 'Sandy loam',
    aliases: ['sandy loam', 'sandy', 'light soil', 'ବାଲିଆ ଦୋରସା'],
    fieldCapacityPct: 32,
    permanentWiltingPointPct: 10,
    managementAllowedDepletion: 0.4, // RAW = 8.8 => trigger <= 23.2%
    drainageClass: 'well',
    effectiveRainfallFactor: 0.65,
    source: 'FAO-56 Light Soil Calibration',
    approvalStatus: 'provisional_expert_review',
    effectiveDate: '2026-04-01',
    version: '1.0.0',
    lastUpdatedBy: 'SYNJAL Agronomy Config',
  },
  {
    soilType: 'Black soil',
    aliases: ['black soil', 'vertisol', 'regur', 'କଳା ମାଟି'],
    fieldCapacityPct: 50,
    permanentWiltingPointPct: 22,
    managementAllowedDepletion: 0.5, // RAW = 14 => trigger <= 36%
    drainageClass: 'poor',
    effectiveRainfallFactor: 0.82,
    source: 'FAO-56 / Western Odisha Vertisol Reference',
    approvalStatus: 'provisional_expert_review',
    effectiveDate: '2026-04-01',
    version: '1.0.0',
    lastUpdatedBy: 'SYNJAL Agronomy Config',
  },
  {
    soilType: 'Loam',
    aliases: ['loam', 'red loam', 'lateritic loam', 'ଦୋରସା ମାଟି'],
    fieldCapacityPct: 38,
    permanentWiltingPointPct: 14,
    managementAllowedDepletion: 0.45, // RAW = 10.8 => trigger <= 27.2%
    drainageClass: 'moderate',
    effectiveRainfallFactor: 0.75,
    source: 'FAO-56 Standard Loam Reference',
    approvalStatus: 'provisional_expert_review',
    effectiveDate: '2026-04-01',
    version: '1.0.0',
    lastUpdatedBy: 'SYNJAL Agronomy Config',
  },
];

export function resolveSoilRule(soilType?: string | null): SoilRule | null {
  if (!soilType || !soilType.trim()) return null;
  const q = soilType.trim().toLowerCase();
  return (
    SOIL_RULES.find(
      (r) =>
        r.soilType.toLowerCase() === q ||
        r.aliases.some((a) => a.toLowerCase() === q || q.includes(a.toLowerCase()))
    ) || null
  );
}
