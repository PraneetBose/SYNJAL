import type { IrrigationEngineInput, ReasonCode } from './irrigation-engine.types.ts';
import { IRRIGATION_SAFETY_RULES } from './rules/irrigation-rules.ts';

export interface ValidationReport {
  isValid: boolean;
  sensorStatus: 'valid' | 'missing' | 'stale' | 'out_of_range';
  sensorAgeMinutes: number | null;
  warnings: string[];
  reasonCodes: ReasonCode[];
}

export function validateEngineInputs(input: IrrigationEngineInput): ValidationReport {
  const warnings: string[] = [];
  const reasonCodes: ReasonCode[] = [];
  const nowMs = input.currentDateIso ? Date.parse(input.currentDateIso) : Date.now();
  const staleLimit = input.maxSensorStaleMinutes ?? IRRIGATION_SAFETY_RULES.maxSensorStaleMinutes;

  if (!Number.isFinite(input.plotAreaAcres) || input.plotAreaAcres <= 0) {
    warnings.push('Invalid plot area; must be greater than 0 acres.');
    return {
      isValid: false,
      sensorStatus: 'missing',
      sensorAgeMinutes: null,
      warnings,
      reasonCodes,
    };
  }

  let sensorStatus: ValidationReport['sensorStatus'] = 'valid';
  let sensorAgeMinutes: number | null = null;

  if (input.soilMoisturePercent === null || input.soilMoisturePercent === undefined) {
    sensorStatus = 'missing';
    reasonCodes.push('SOIL_SENSOR_MISSING');
    warnings.push('Live soil moisture reading is missing.');
  } else if (
    !Number.isFinite(input.soilMoisturePercent) ||
    input.soilMoisturePercent < IRRIGATION_SAFETY_RULES.minValidSensorPct ||
    input.soilMoisturePercent > IRRIGATION_SAFETY_RULES.maxValidSensorPct
  ) {
    sensorStatus = 'out_of_range';
    reasonCodes.push('SOIL_SENSOR_OUT_OF_RANGE');
    warnings.push(`Invalid soil moisture value (${input.soilMoisturePercent}%); expected 0-100%.`);
  } else if (input.soilMoistureRecordedAtIso) {
    const recMs = Date.parse(input.soilMoistureRecordedAtIso);
    if (!Number.isFinite(recMs)) {
      sensorStatus = 'stale';
      reasonCodes.push('SOIL_SENSOR_STALE');
      warnings.push('Sensor timestamp could not be parsed.');
    } else {
      sensorAgeMinutes = Math.max(0, Math.round((nowMs - recMs) / 60000));
      if (sensorAgeMinutes > staleLimit) {
        sensorStatus = 'stale';
        reasonCodes.push('SOIL_SENSOR_STALE');
        warnings.push(`Soil moisture reading is stale (${sensorAgeMinutes} min old; limit ${staleLimit} min).`);
      }
    }
  }

  if (
    input.forecastRainfall24hMm === null ||
    input.forecastRainfall24hMm === undefined
  ) {
    reasonCodes.push('WEATHER_DATA_MISSING');
    warnings.push('Weather forecast rainfall data unavailable.');
  }

  return {
    isValid: true,
    sensorStatus,
    sensorAgeMinutes,
    warnings,
    reasonCodes,
  };
}
