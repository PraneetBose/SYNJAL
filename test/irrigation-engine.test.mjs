import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateIrrigationRecommendation,
  explainRecommendationBilingual,
  resolveDiscomForDistrict,
  evaluateSoilMoisture,
  resolveSoilRule,
  resolveCropRule,
  evaluateCropWaterRequirement,
  evaluateLocationTariffAndCost,
  IRRIGATION_ENGINE_RULE_VERSION,
} from '../shared/irrigation-engine/index.ts';

function daysAgoIso(days, nowIso = '2026-08-15T10:00:00.000Z') {
  return new Date(new Date(nowIso).getTime() - days * 86400000).toISOString().slice(0, 10);
}

const NOW_ISO = '2026-08-15T10:00:00.000Z';
const FRESH_SENSOR_ISO = '2026-08-15T09:50:00.000Z';

function makeValidBaseInput(overrides = {}) {
  return {
    farmerId: 'JAL-OD-000001',
    farmId: 'farm_001',
    plotId: 'plot_104a',
    district: 'Sambalpur',
    block: 'Katarbaga',
    plotAreaAcres: 2.471, // ~1.0 hectare for clean mm->m3 checks
    soilType: 'Sandy Loam',
    cropId: 'crop_paddy_kharif',
    cropName: 'Kharif Paddy (Swarna MTU-7029)',
    sowingDate: daysAgoIso(40, NOW_ISO), // Vegetative Tillering (day 40)
    currentDateIso: NOW_ISO,
    soilMoisturePercent: 17, // Below Sandy Loam FC(23) - RAW(23-10)*0.40 = 17.8%
    soilMoistureRecordedAtIso: FRESH_SENSOR_ISO,
    recentRainfallMm: 0,
    forecastRainfall24hMm: 0,
    forecastPrecipitationProbPct: 10,
    et0MmPerDay: 4.5,
    schemeId: 'scheme_hirakud_01',
    schemeName: 'Hirakud Lift Irrigation Unit 1',
    isMegaLiftScheme: false,
    electricityAvailable: true,
    pumps: [
      {
        pumpId: 'pmp_01',
        pumpName: 'Pump 1 VT-50HP',
        status: 'idle',
        ratingKw: 37.3,
        flowRateLps: 138,
      },
    ],
    ...overrides,
  };
}

describe('Rule-Based Irrigation Decision Engine — Core Decisions', () => {
  test('1. Triggers IRRIGATION_REQUIRED when soil depletion exceeds RAW threshold', () => {
    const soil = resolveSoilRule('Sandy Loam');
    assert.ok(soil);
    // Sandy Loam: FC=32, PWP=10, MAD=0.4 -> RAW=8.8 -> trigger at <= 23.2%
    const soilEval = evaluateSoilMoisture(soil, 17);
    assert.equal(soilEval.readilyAvailableWaterPct, 8.8);
    assert.equal(soilEval.depletionPct, 15);
    assert.equal(soilEval.thresholdReached, true);

    const rec = evaluateIrrigationRecommendation(makeValidBaseInput());
    assert.equal(rec.decision, 'IRRIGATION_REQUIRED');
    assert.ok(rec.reasonCodes.includes('SOIL_MOISTURE_BELOW_THRESHOLD'));
    assert.equal(rec.ruleVersion, IRRIGATION_ENGINE_RULE_VERSION);
    assert.equal(rec.advisoryOnly, true);
    assert.equal(rec.requiresAuthorityApproval, true);
    assert.ok((rec.estimatedWaterRequirementM3 ?? 0) > 0);
    assert.equal(rec.actualMeasuredDeliveryM3, null);
  });

  test('2. Returns NO_IRRIGATION_REQUIRED when root-zone moisture is above threshold', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({ soilMoisturePercent: 27 }) // > 23.2% trigger
    );
    assert.equal(rec.decision, 'NO_IRRIGATION_REQUIRED');
    assert.ok(rec.reasonCodes.includes('SOIL_MOISTURE_ADEQUATE'));
  });

  test('3. Critical growth stage protects crop from automatic rain postponement', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        sowingDate: daysAgoIso(78, NOW_ISO), // Panicle Initiation & Flowering (critical)
        soilMoisturePercent: 16,
        forecastRainfall24hMm: 22,
        forecastPrecipitationProbPct: 80,
      })
    );
    assert.equal(rec.decision, 'IRRIGATION_REQUIRED');
    assert.ok(rec.reasonCodes.includes('CRITICAL_CROP_STAGE'));
    assert.ok(rec.reasonCodes.includes('CRITICAL_STAGE_RAIN_OVERRIDE_GUARD'));
    assert.ok(rec.priority === 'HIGH' || rec.priority === 'CRITICAL');
  });

  test('4. Non-critical stage postpones safely when effective rainfall is sufficient', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        sowingDate: daysAgoIso(105, NOW_ISO), // Grain Filling allows rain postponement
        soilMoisturePercent: 17,
        recentRainfallMm: 18,
        forecastRainfall24hMm: 20,
        forecastPrecipitationProbPct: 85,
      })
    );
    assert.equal(rec.decision, 'POSTPONE_AND_RECHECK');
    assert.ok(rec.reasonCodes.includes('SUFFICIENT_EFFECTIVE_RAINFALL'));
  });

  test('5. Low forecast confidence does NOT defer dry irrigation automatically', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        sowingDate: daysAgoIso(105, NOW_ISO),
        soilMoisturePercent: 16,
        recentRainfallMm: 0,
        forecastRainfall24hMm: 20,
        forecastPrecipitationProbPct: 25, // Below 60% confidence gate
      })
    );
    assert.equal(rec.decision, 'IRRIGATION_REQUIRED');
    assert.ok(rec.reasonCodes.includes('INSUFFICIENT_EFFECTIVE_RAINFALL'));
  });

  test('6. Ripening/Maturity stage withholds irrigation even if sensor reads dry', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        sowingDate: daysAgoIso(130, NOW_ISO), // Ripening & Harvesting (days 121-150)
        soilMoisturePercent: 12,
      })
    );
    assert.equal(rec.decision, 'NO_IRRIGATION_REQUIRED');
    assert.ok(rec.reasonCodes.includes('NO_IRRIGATION_MATURITY_STAGE'));
    assert.equal(rec.estimatedWaterRequirementM3, 0);
  });
});

describe('Rule-Based Engine — Validation, Sensor Safety & Agronomic Gaps', () => {
  test('7. Missing soil sensor refuses blind irrigation command (INSUFFICIENT_DATA / MANUAL_REVIEW)', () => {
    const normalRec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        sowingDate: daysAgoIso(105, NOW_ISO), // non-critical Grain Filling stage
        soilMoisturePercent: null,
        soilMoistureRecordedAtIso: null,
      })
    );
    assert.equal(normalRec.decision, 'INSUFFICIENT_DATA');
    assert.equal(normalRec.estimatedWaterRequirementM3, null);
    assert.ok(normalRec.reasonCodes.includes('SOIL_SENSOR_MISSING'));

    const critRec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        sowingDate: daysAgoIso(78, NOW_ISO),
        soilMoisturePercent: null,
        soilMoistureRecordedAtIso: null,
      })
    );
    assert.equal(critRec.decision, 'MANUAL_REVIEW');
    assert.equal(critRec.estimatedWaterRequirementM3, null);
  });

  test('8. Stale sensor (> 30 min) triggers SOIL_SENSOR_STALE and halts auto dispatch', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        soilMoisturePercent: 14,
        soilMoistureRecordedAtIso: '2026-08-15T08:00:00.000Z', // 120 mins old
        maxSensorStaleMinutes: 30,
      })
    );
    assert.ok(rec.reasonCodes.includes('SOIL_SENSOR_STALE'));
    assert.equal(rec.estimatedWaterRequirementM3, null);
  });

  test('9. Out-of-range soil sensor (<0 or >100) triggers SOIL_SENSOR_OUT_OF_RANGE', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({ soilMoisturePercent: 145 })
    );
    assert.ok(rec.reasonCodes.includes('SOIL_SENSOR_OUT_OF_RANGE'));
    assert.equal(rec.estimatedWaterRequirementM3, null);
  });

  test('10. Unconfigured crop returns INSUFFICIENT_AGRONOMIC_DATA without inventing values', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({ cropId: 'crop_unconfigured', cropName: 'Dragon Fruit Exotic' })
    );
    assert.equal(rec.decision, 'INSUFFICIENT_AGRONOMIC_DATA');
    assert.ok(rec.reasonCodes.includes('MISSING_CROP_CONFIGURATION'));
    assert.equal(rec.estimatedWaterRequirementM3, null);
  });

  test('11. Unconfigured soil returns INSUFFICIENT_AGRONOMIC_DATA', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({ soilType: 'Volcanic Basalt' })
    );
    assert.equal(rec.decision, 'INSUFFICIENT_AGRONOMIC_DATA');
    assert.ok(rec.reasonCodes.includes('MISSING_SOIL_CONFIGURATION'));
  });

  test('12. Missing ET0 degrades gracefully using validated stage target depth + warning', () => {
    const rec = evaluateIrrigationRecommendation(makeValidBaseInput({ et0MmPerDay: null }));
    assert.equal(rec.decision, 'IRRIGATION_REQUIRED');
    assert.ok(rec.reasonCodes.includes('MISSING_ET0_USING_STAGE_DEPTH'));
    assert.ok((rec.estimatedWaterRequirementM3 ?? 0) > 0);
  });
});

describe('Rule-Based Engine — Pump Scheduling Safety, Crop/Soil Diversity & Tariffs', () => {
  test('13. Fault/maintenance pumps are never scheduled and yield MANUAL_REVIEW', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        pumps: [{ pumpId: 'pmp_fault', pumpName: 'Faulty Pump', status: 'fault', ratingKw: 50, flowRateLps: 100 }],
      })
    );
    assert.equal(rec.decision, 'MANUAL_REVIEW');
    assert.ok(rec.reasonCodes.includes('PUMP_UNAVAILABLE'));
    assert.equal(rec.recommendedTime, null);
  });

  test('14. Insufficient scheme water supply triggers WATER_SUPPLY_INSUFFICIENT', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({ availableWaterLitres: 500 })
    );
    assert.equal(rec.decision, 'MANUAL_REVIEW');
    assert.ok(rec.reasonCodes.includes('WATER_SUPPLY_INSUFFICIENT'));
  });

  test('15. Prevents double-booking and detects full-day schedule conflicts', () => {
    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        schemeOperatingHours: { startHour: 8, endHour: 12 },
        existingSchedules: [
          {
            pumpId: 'pmp_01',
            startTimeIso: '2026-08-14T00:00:00.000Z',
            endTimeIso: '2026-08-17T00:00:00.000Z',
          },
        ],
      })
    );
    assert.equal(rec.decision, 'MANUAL_REVIEW');
    assert.ok(rec.reasonCodes.includes('PUMP_SCHEDULE_CONFLICT'));
  });

  test('16. ET0 * Kc formula & 1 mm/ha = 10 m3 holds across upland crops (Mustard + Clay Loam)', () => {
    const mustard = resolveCropRule('mustard_rabi', 'Mustard');
    assert.ok(mustard);
    const stage = mustard.stages[1]; // Siliqua Development (minIntervalDays=6, kc=1.1)
    const water = evaluateCropWaterRequirement({
      plotAreaAcres: 2.47105, // ~1.0000 ha
      cropRule: mustard,
      stage,
      et0MmPerDay: 5.0,
      effectiveRainfallMm: 6.0,
    });
    // ETc = 5.0 * 1.1 = 5.5 mm/day; over 6 days = 33.0 mm - 6 mm = 27.0 mm net
    assert.equal(water.etcMmPerDay, 5.5);
    assert.equal(water.netRequirementMm, 27);
    // 1 mm/ha = 10 m3 -> 27 mm * 1.0 ha * 10 = 270 m3 net
    assert.ok(Math.abs(water.netRequirementM3 - 270) < 0.2);

    const rec = evaluateIrrigationRecommendation(
      makeValidBaseInput({
        cropId: 'mustard_rabi',
        cropName: 'Mustard / Rai (Rabi)',
        soilType: 'Clay Loam',
        soilMoisturePercent: 25, // below Clay Loam FC(45) - RAW(27*0.5=13.5) = 31.5%
        sowingDate: daysAgoIso(35, NOW_ISO),
      })
    );
    assert.equal(rec.decision, 'IRRIGATION_REQUIRED');
  });

  test('17. Maps Odisha districts to exact OERC FY 2026-27 DISCOMs & Mega Lift Solar Rebate', () => {
    assert.equal(resolveDiscomForDistrict('Sambalpur').discom, 'TPWODL');
    assert.equal(resolveDiscomForDistrict('Khordha').discom, 'TPCODL');
    assert.equal(resolveDiscomForDistrict('Balasore').discom, 'TPNODL');
    assert.equal(resolveDiscomForDistrict('Ganjam').discom, 'TPSODL');

    const paddy = resolveCropRule('paddy_kharif');
    const megaSolar = evaluateLocationTariffAndCost({
      district: 'Cuttack',
      plotAreaAcres: 2.0,
      cropRule: paddy,
      grossRequirementM3: 400,
      isMegaLiftScheme: true,
      currentHour: 11, // Solar Hours 08-16 -> ₹2.00 rebate vs ₹1.00 non-solar
    });
    assert.equal(megaSolar.discom, 'TPCODL');
    assert.equal(megaSolar.solarWindowRateInrPerUnit, 4.2);
    assert.equal(megaSolar.effectiveEnergyRateInrPerUnit, 4.2);
    assert.ok(megaSolar.estimatedSavingsInr > 0);
    assert.ok(megaSolar.estimatedPlotSeasonalWaterFeeInr > 0);
  });

  test('18. Deterministic explainer renders bilingual EN + Odia without LLMs', () => {
    const rec = evaluateIrrigationRecommendation(makeValidBaseInput());
    const exp = explainRecommendationBilingual(rec);
    assert.ok(exp.en.headline.length > 5);
    assert.ok(exp.or.headline.length > 5);
    assert.equal(exp.traces.length, rec.reasonCodes.length);
  });
});
