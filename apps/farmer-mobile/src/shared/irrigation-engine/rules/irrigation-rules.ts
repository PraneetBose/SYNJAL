import type { DiscomTariffConfig, OdishaDiscomCode } from '../irrigation-engine.types.ts';

export const IRRIGATION_ENGINE_RULE_VERSION = '2026.1-oerc-dowr';

export const IRRIGATION_SAFETY_RULES = {
  maxSensorStaleMinutes: 30,
  minValidSensorPct: 0,
  maxValidSensorPct: 100,
  dryThresholdAlertPct: 30, // User-requested low humidity/moisture threshold alert
  minConfidenceRainPostponePct: 60,
  minEffectiveRainfallMmToDefer: 10,
  acresToHectaresFactor: 0.404686,
  mmPerHectareToM3: 10, // 1 mm of water over 1 hectare = 10 m3
  defaultHoursPerIrrigationWindow: 3,
} as const;

export const SOIL_MOISTURE_DRY_ALERT_THRESHOLD_PCT = IRRIGATION_SAFETY_RULES.dryThresholdAlertPct;

/**
 * Official OERC Retail Supply Tariff (FY 2026-27 w.e.f. 01.04.2026)
 * Case Nos. 124-139/2025 for TPCODL, TPNODL, TPWODL & TPSODL.
 */
export const ODISHA_DISCOM_TARIFFS: Record<OdishaDiscomCode, DiscomTariffConfig> = {
  TPWODL: {
    discom: 'TPWODL',
    discomName: 'TP Western Odisha Distribution Ltd.',
    headquarters: 'Burla, Sambalpur',
    tariffOrderRef: 'OERC Order dt. 24.03.2026 (Case Nos. 128-131/2025)',
    effectiveFrom: '2026-04-01',
    ltIrrigationRateInrPerKwh: 1.5,
    ltPromptRebatePerKwh: 0.1,
    htIrrigationRateInrPerKvah: 1.4,
    megaLiftSolarRebateInrPerUnit: 2.0,
    megaLiftNonSolarRebateInrPerUnit: 1.0,
    solarHours: { startHour: 8, endHour: 16 },
    peakHours: { startHour: 18, endHour: 24 },
  },
  TPCODL: {
    discom: 'TPCODL',
    discomName: 'TP Central Odisha Distribution Ltd.',
    headquarters: 'Bhubaneswar',
    tariffOrderRef: 'OERC Order dt. 24.03.2026 (Case Nos. 136-139/2025)',
    effectiveFrom: '2026-04-01',
    ltIrrigationRateInrPerKwh: 1.5,
    ltPromptRebatePerKwh: 0.1,
    htIrrigationRateInrPerKvah: 1.4,
    megaLiftSolarRebateInrPerUnit: 2.0,
    megaLiftNonSolarRebateInrPerUnit: 1.0,
    solarHours: { startHour: 8, endHour: 16 },
    peakHours: { startHour: 18, endHour: 24 },
  },
  TPNODL: {
    discom: 'TPNODL',
    discomName: 'TP Northern Odisha Distribution Ltd.',
    headquarters: 'Januganj, Balasore',
    tariffOrderRef: 'OERC Order dt. 24.03.2026 (Case Nos. 124-127/2025)',
    effectiveFrom: '2026-04-01',
    ltIrrigationRateInrPerKwh: 1.5,
    ltPromptRebatePerKwh: 0.1,
    htIrrigationRateInrPerKvah: 1.4,
    megaLiftSolarRebateInrPerUnit: 2.0,
    megaLiftNonSolarRebateInrPerUnit: 1.0,
    solarHours: { startHour: 8, endHour: 16 },
    peakHours: { startHour: 18, endHour: 24 },
  },
  TPSODL: {
    discom: 'TPSODL',
    discomName: 'TP Southern Odisha Distribution Ltd.',
    headquarters: 'Courtpeta, Berhampur, Ganjam',
    tariffOrderRef: 'OERC Order dt. 24.03.2026 (Case Nos. 132-135/2025)',
    effectiveFrom: '2026-04-01',
    ltIrrigationRateInrPerKwh: 1.5,
    ltPromptRebatePerKwh: 0.1,
    htIrrigationRateInrPerKvah: 1.4,
    megaLiftSolarRebateInrPerUnit: 2.0,
    megaLiftNonSolarRebateInrPerUnit: 1.0,
    solarHours: { startHour: 8, endHour: 16 },
    peakHours: { startHour: 18, endHour: 24 },
  },
};

const DISTRICT_TO_DISCOM: Record<string, OdishaDiscomCode> = {
  // TPWODL (Western)
  sambalpur: 'TPWODL',
  bargarh: 'TPWODL',
  balangir: 'TPWODL',
  boudh: 'TPWODL',
  deogarh: 'TPWODL',
  jharsuguda: 'TPWODL',
  kalahandi: 'TPWODL',
  nuapada: 'TPWODL',
  subarnapur: 'TPWODL',
  sundargarh: 'TPWODL',
  // TPCODL (Central)
  cuttack: 'TPCODL',
  puri: 'TPCODL',
  angul: 'TPCODL',
  dhenkanal: 'TPCODL',
  jagatsinghpur: 'TPCODL',
  kendrapada: 'TPCODL',
  khordha: 'TPCODL',
  nayagarh: 'TPCODL',
  // TPNODL (Northern)
  balasore: 'TPNODL',
  bhadrak: 'TPNODL',
  jajpur: 'TPNODL',
  keonjhar: 'TPNODL',
  mayurbhanj: 'TPNODL',
  // TPSODL (Southern)
  ganjam: 'TPSODL',
  gajapati: 'TPSODL',
  kandhamal: 'TPSODL',
  koraput: 'TPSODL',
  malkangiri: 'TPSODL',
  nabarangpur: 'TPSODL',
  rayagada: 'TPSODL',
};

export function resolveDiscomForDistrict(districtIdOrName?: string | null): DiscomTariffConfig {
  const key = (districtIdOrName || '').trim().toLowerCase();
  const code: OdishaDiscomCode = DISTRICT_TO_DISCOM[key] || 'TPWODL';
  return ODISHA_DISCOM_TARIFFS[code];
}
