/**
 * Water Loss & Unaccounted Water Monitoring Module
 * Computes conveyance/distribution difference without assuming every variance is a pipeline leak
 * and without inventing readings when scheme flow meters are unavailable.
 */

export type WaterLossStatus =
  | 'MONITORING_ACTIVE'
  | 'UNSUPPORTED_NO_METER'
  | 'SENSOR_ANOMALY';

export type UncertaintyFactorCode =
  | 'measurement_uncertainty'
  | 'storage_evaporation_and_seepage'
  | 'unmetered_tail_outlets'
  | 'missing_interval_readings'
  | 'distribution_loss';

export interface WaterLossInput {
  schemeId?: string;
  schemeName?: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  waterPumpedLitres?: number | null;
  waterDeliveredLitres?: number | null;
  auditClassification?: 'measured' | 'calculated' | 'estimated' | 'simulated' | string | null;
  isSimulated?: boolean;
  recordedAtIso?: string | null;
}

export interface WaterLossEvaluation {
  status: WaterLossStatus;
  monitoringSupported: boolean;
  measurementStatus: 'measured' | 'estimated' | 'unavailable';
  isSimulated: boolean;
  schemeName: string;
  periodStart: string | null;
  periodEnd: string | null;
  recordedAtIso: string | null;
  totalWaterPumpedLitres: number | null;
  totalWaterDeliveredLitres: number | null;
  unaccountedWaterLitres: number | null;
  lossPercentage: number | null;
  possibleFactors: UncertaintyFactorCode[];
  summaryEn: string;
  summaryOr: string;
}

export function evaluateWaterLossMonitoring(input: WaterLossInput): WaterLossEvaluation {
  const schemeName = input.schemeName || 'Assigned Lift Scheme';
  const isSimulated = Boolean(input.isSimulated || input.auditClassification === 'simulated');

  const pumped = input.waterPumpedLitres;
  const delivered = input.waterDeliveredLitres;

  if (
    typeof pumped !== 'number' ||
    !Number.isFinite(pumped) ||
    pumped <= 0 ||
    typeof delivered !== 'number' ||
    !Number.isFinite(delivered) ||
    delivered < 0
  ) {
    return {
      status: 'UNSUPPORTED_NO_METER',
      monitoringSupported: false,
      measurementStatus: 'unavailable',
      isSimulated,
      schemeName,
      periodStart: input.periodStart || null,
      periodEnd: input.periodEnd || null,
      recordedAtIso: input.recordedAtIso || null,
      totalWaterPumpedLitres: null,
      totalWaterDeliveredLitres: null,
      unaccountedWaterLitres: null,
      lossPercentage: null,
      possibleFactors: ['missing_interval_readings'],
      summaryEn: `Flow-meter water loss monitoring is not yet supported for ${schemeName} because verified intake and outlet flow readings are unavailable.`,
      summaryOr: `${schemeName} ପାଇଁ ଜଳ ପ୍ରବାହ ମିଟର ତଥ୍ୟ ଉପଲବ୍ଧ ନଥିବାରୁ ଜଳ କ୍ଷତି ନିରୀକ୍ଷଣ ଏପର୍ଯ୍ୟନ୍ତ ସକ୍ରିୟ ହୋଇନାହିଁ।`,
    };
  }

  const measurementStatus: 'measured' | 'estimated' =
    input.auditClassification === 'measured' && !isSimulated ? 'measured' : 'estimated';

  if (delivered > pumped) {
    return {
      status: 'SENSOR_ANOMALY',
      monitoringSupported: true,
      measurementStatus,
      isSimulated,
      schemeName,
      periodStart: input.periodStart || null,
      periodEnd: input.periodEnd || null,
      recordedAtIso: input.recordedAtIso || null,
      totalWaterPumpedLitres: Number(pumped.toFixed(2)),
      totalWaterDeliveredLitres: Number(delivered.toFixed(2)),
      unaccountedWaterLitres: Number((pumped - delivered).toFixed(2)),
      lossPercentage: 0,
      possibleFactors: ['measurement_uncertainty', 'storage_evaporation_and_seepage', 'missing_interval_readings'],
      summaryEn: `Delivered volume exceeds intake pump discharge on ${schemeName}; check meter calibration, intermediate tank carry-over storage, or unsynchronized reading windows.`,
      summaryOr: `${schemeName} ରେ ଯୋଗାଣ ମାପ ଉତ୍ତୋଳନ ଠାରୁ ଅଧିକ ଅଛି; ମିଟର କ୍ୟାଲିବ୍ରେସନ୍ କିମ୍ବା ଟ୍ୟାଙ୍କ ସଂରକ୍ଷଣ ଯାଞ୍ଚ କରନ୍ତୁ।`,
    };
  }

  const unaccounted = Number((pumped - delivered).toFixed(2));
  const lossPct = Number(((unaccounted / pumped) * 100).toFixed(2));

  const possibleFactors: UncertaintyFactorCode[] = [
    'measurement_uncertainty',
    'unmetered_tail_outlets',
    'storage_evaporation_and_seepage',
  ];
  if (lossPct > 12) {
    possibleFactors.push('distribution_loss');
  }

  return {
    status: 'MONITORING_ACTIVE',
    monitoringSupported: true,
    measurementStatus,
    isSimulated,
    schemeName,
    periodStart: input.periodStart || null,
    periodEnd: input.periodEnd || null,
    recordedAtIso: input.recordedAtIso || null,
    totalWaterPumpedLitres: Number(pumped.toFixed(2)),
    totalWaterDeliveredLitres: Number(delivered.toFixed(2)),
    unaccountedWaterLitres: unaccounted,
    lossPercentage: lossPct,
    possibleFactors,
    summaryEn:
      `${lossPct}% (${unaccounted.toLocaleString('en-IN')} L) unaccounted difference between intake and delivery meters; may reflect unmetered outlets, evaporation/storage, meter tolerance, or distribution loss.`,
    summaryOr:
      `ଉତ୍ତୋଳନ ଓ ଯୋଗାଣ ମଧ୍ୟରେ ${lossPct}% (${unaccounted.toLocaleString('en-IN')} ଲି.) ପାର୍ଥକ୍ୟ ଅଛି; ଏହା ଅଣ-ମିଟର ଆଉଟଲେଟ୍, ବାଷ୍ପୀଭବନ କିମ୍ବା ବଣ୍ଟନ କ୍ଷତି ଯୋଗୁଁ ହୋଇପାରେ।`,
  };
}
