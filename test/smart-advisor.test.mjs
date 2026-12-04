import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSmartWaterAdvisor,
  evaluateWaterLossMonitoring,
  evaluateEnergyAnalytics,
  evaluateSmartAdvisorNotifications,
  DEFAULT_ADVISOR_NOTIFICATION_PREFS,
} from '../shared/irrigation-engine/index.ts';

const NOW_ISO = '2026-08-15T10:00:00.000Z';
const FRESH_SENSOR_ISO = '2026-08-15T09:50:00.000Z';
const STALE_SENSOR_ISO = '2026-08-15T07:00:00.000Z';

function daysAgoIso(days) {
  return new Date(Date.parse(NOW_ISO) - days * 86400000).toISOString().slice(0, 10);
}

function baseAdvisorInput(overrides = {}) {
  return {
    irrigationInput: {
      farmerId: 'JAL-OD-000001',
      farmId: 'farm_001',
      plotId: 'plot_104a',
      district: 'Sambalpur',
      plotAreaAcres: 2.0,
      soilType: 'Sandy Loam',
      cropId: 'paddy_kharif',
      cropName: 'Paddy (Kharif / Sarada Dhan)',
      sowingDate: daysAgoIso(75),
      currentDateIso: NOW_ISO,
      soilMoisturePercent: 16,
      soilMoistureRecordedAtIso: FRESH_SENSOR_ISO,
      recentRainfallMm: 0,
      forecastRainfall24hMm: 0,
      forecastPrecipitationProbPct: 10,
      et0MmPerDay: 4.5,
      schemeId: 'scheme_hirakud_01',
      schemeName: 'Hirakud Lift Irrigation Unit 1',
      ...(overrides.irrigationInput || {}),
    },
    waterLossInput: overrides.waterLossInput ?? undefined,
    energyInput: overrides.energyInput ?? undefined,
    soilSensorTimestamp: overrides.soilSensorTimestamp ?? FRESH_SENSOR_ISO,
    weatherTimestamp: overrides.weatherTimestamp ?? NOW_ISO,
  };
}

describe('Smart Water & Energy Advisor — Irrigation & Sensor Safety', () => {
  test('1. Low soil moisture triggers IRRIGATION_REQUIRED + moisture insight', () => {
    const report = evaluateSmartWaterAdvisor(baseAdvisorInput());
    assert.equal(report.recommendation.decision, 'IRRIGATION_REQUIRED');
    assert.ok(report.insights.some((i) => i.type === 'SOIL_MOISTURE_BELOW_THRESHOLD' && i.measurementStatus === 'measured'));
  });

  test('2. Sufficient soil moisture returns NO_IRRIGATION_REQUIRED', () => {
    const report = evaluateSmartWaterAdvisor(
      baseAdvisorInput({ irrigationInput: { soilMoisturePercent: 28 } })
    );
    assert.equal(report.recommendation.decision, 'NO_IRRIGATION_REQUIRED');
    assert.ok(!report.insights.some((i) => i.type === 'SOIL_MOISTURE_BELOW_THRESHOLD'));
  });

  test('3. Recent rainfall covers non-critical crop stage and emits traceable rainfall insight', () => {
    const report = evaluateSmartWaterAdvisor(
      baseAdvisorInput({
        irrigationInput: {
          sowingDate: daysAgoIso(105), // Grain Filling (allows postponement)
          soilMoisturePercent: 18,
          recentRainfallMm: 22,
          forecastRainfall24hMm: 15,
          forecastPrecipitationProbPct: 80,
        },
      })
    );
    assert.equal(report.recommendation.decision, 'POSTPONE_AND_RECHECK');
    const rainInsight = report.insights.find((i) => i.type === 'SUFFICIENT_RECENT_RAINFALL');
    assert.ok(rainInsight);
    assert.equal(rainInsight.measurementStatus, 'estimated');
    assert.ok(rainInsight.sourceData.includes('Open-Meteo'));
  });

  test('4. Different crop stages alter criticality and maturity cutoff safely', () => {
    const flowering = evaluateSmartWaterAdvisor(
      baseAdvisorInput({ irrigationInput: { sowingDate: daysAgoIso(75), soilMoisturePercent: 15 } })
    );
    const ripening = evaluateSmartWaterAdvisor(
      baseAdvisorInput({ irrigationInput: { sowingDate: daysAgoIso(130), soilMoisturePercent: 15 } })
    );
    assert.equal(flowering.recommendation.decision, 'IRRIGATION_REQUIRED');
    assert.equal(ripening.recommendation.decision, 'NO_IRRIGATION_REQUIRED');
    assert.equal(ripening.recommendation.estimatedWaterRequirementM3, 0);
  });

  test('5. Missing sensor data fails safely without guessing water demand', () => {
    const report = evaluateSmartWaterAdvisor(
      baseAdvisorInput({
        irrigationInput: {
          sowingDate: daysAgoIso(105),
          soilMoisturePercent: null,
          soilMoistureRecordedAtIso: null,
        },
      })
    );
    assert.equal(report.recommendation.decision, 'INSUFFICIENT_DATA');
    assert.equal(report.recommendation.estimatedWaterRequirementM3, null);
  });

  test('6. Stale sensor data is rejected for automated irrigation trigger', () => {
    const report = evaluateSmartWaterAdvisor(
      baseAdvisorInput({
        irrigationInput: {
          sowingDate: daysAgoIso(105),
          soilMoisturePercent: 12,
          soilMoistureRecordedAtIso: STALE_SENSOR_ISO,
        },
      })
    );
    assert.ok(report.recommendation.reasonCodes.includes('SOIL_SENSOR_STALE'));
    assert.equal(report.recommendation.estimatedWaterRequirementM3, null);
  });

  test('7. Invalid sensor values (<0 or >100) are rejected safely', () => {
    const low = evaluateSmartWaterAdvisor(
      baseAdvisorInput({ irrigationInput: { soilMoisturePercent: -10 } })
    );
    const high = evaluateSmartWaterAdvisor(
      baseAdvisorInput({ irrigationInput: { soilMoisturePercent: 150 } })
    );
    assert.ok(low.recommendation.reasonCodes.includes('SOIL_SENSOR_OUT_OF_RANGE'));
    assert.ok(high.recommendation.reasonCodes.includes('SOIL_SENSOR_OUT_OF_RANGE'));
  });
});

describe('Water Loss Monitoring & Energy Analytics', () => {
  test('8. Calculates unaccounted water & loss percentage cleanly with non-leak uncertainty factors', () => {
    const wl = evaluateWaterLossMonitoring({
      schemeId: 'scheme_hirakud_01',
      schemeName: 'Hirakud Unit 1',
      waterPumpedLitres: 1000000,
      waterDeliveredLitres: 820000,
      auditClassification: 'measured',
      recordedAtIso: NOW_ISO,
    });
    assert.equal(wl.status, 'MONITORING_ACTIVE');
    assert.equal(wl.measurementStatus, 'measured');
    assert.equal(wl.unaccountedWaterLitres, 180000);
    assert.equal(wl.lossPercentage, 18);
    assert.ok(wl.possibleFactors.includes('unmetered_tail_outlets'));
    assert.ok(wl.possibleFactors.includes('measurement_uncertainty'));
  });

  test('9. Zero or missing flow readings report UNSUPPORTED_NO_METER without fake values', () => {
    const missing = evaluateWaterLossMonitoring({ schemeName: 'Unmetered Scheme' });
    const zeroPumped = evaluateWaterLossMonitoring({
      schemeName: 'Zero Meter Scheme',
      waterPumpedLitres: 0,
      waterDeliveredLitres: 0,
    });
    assert.equal(missing.status, 'UNSUPPORTED_NO_METER');
    assert.equal(missing.lossPercentage, null);
    assert.equal(zeroPumped.status, 'UNSUPPORTED_NO_METER');
    assert.equal(zeroPumped.unaccountedWaterLitres, null);
  });

  test('10. Energy cost calculation distinguishes measured basis & detects high-intensity increase', () => {
    const ea = evaluateEnergyAnalytics({
      district: 'Sambalpur',
      measuredEnergyKwh: 320,
      measuredElectricityCostInr: 448,
      waterPumpedLitres: 1000000,
      waterDeliveredLitres: 800000,
      pumpRatingKw: 40,
      baselineEnergyIntensityKwhPer1000L: 0.25,
      recordedAtIso: NOW_ISO,
    });
    assert.equal(ea.status, 'MEASURED_ACTIVE');
    assert.equal(ea.dataBasis, 'measured');
    assert.equal(ea.efficiencyAssumed, false);
    assert.equal(ea.pumpRuntimeHours, 8);
    assert.equal(ea.waterDeliveredPerKwhLitres, 2500);
    assert.equal(ea.energyIntensityKwhPer1000L, 0.32);
    assert.equal(ea.energyDeviationPct, 28);
  });

  test('11. Missing energy readings return UNSUPPORTED_NO_ENERGY_METER without inventing values', () => {
    const ea = evaluateEnergyAnalytics({ district: 'Cuttack' });
    assert.equal(ea.status, 'UNSUPPORTED_NO_ENERGY_METER');
    assert.equal(ea.dataBasis, 'unavailable');
    assert.equal(ea.electricityConsumedKwh, null);
    assert.equal(ea.pumpRuntimeHours, null);
  });
});

describe('Notification Rules & Repeat Cooldown Guards', () => {
  test('12. Prevents repeated alerts inside cooldown, honors pause prefs, and ignores stale/simulated inputs', () => {
    const report = evaluateSmartWaterAdvisor(
      baseAdvisorInput({
        waterLossInput: {
          schemeName: 'Hirakud Unit 1',
          waterPumpedLitres: 1000000,
          waterDeliveredLitres: 780000, // 22% difference
          auditClassification: 'measured',
          recordedAtIso: NOW_ISO,
        },
        energyInput: {
          measuredEnergyKwh: 320,
          waterPumpedLitres: 1000000,
          baselineEnergyIntensityKwhPer1000L: 0.24, // +33% increase
          recordedAtIso: NOW_ISO,
        },
      })
    );

    const first = evaluateSmartAdvisorNotifications({
      recommendation: report.recommendation,
      waterLoss: report.waterLoss,
      energyAnalytics: report.energyAnalytics,
      sensorLiveAndFresh: true,
      weatherLive: true,
      soilMoisturePercent: 16,
      cropName: 'Paddy',
      preferences: DEFAULT_ADVISOR_NOTIFICATION_PREFS,
      existingNotifications: [],
      nowIso: NOW_ISO,
    });
    assert.ok(first.some((n) => n.condition === 'IRRIGATION_REQUIRED'));
    assert.ok(first.some((n) => n.condition === 'WATER_DELIVERY_DIFFERENCE'));
    assert.ok(first.some((n) => n.condition === 'HIGH_PUMP_ENERGY'));

    // Second pass 10 minutes later must emit 0 duplicates due to 120-min cooldown
    const tenMinsLater = new Date(Date.parse(NOW_ISO) + 10 * 60000).toISOString();
    const repeat = evaluateSmartAdvisorNotifications({
      recommendation: report.recommendation,
      waterLoss: report.waterLoss,
      energyAnalytics: report.energyAnalytics,
      sensorLiveAndFresh: true,
      weatherLive: true,
      soilMoisturePercent: 16,
      cropName: 'Paddy',
      preferences: DEFAULT_ADVISOR_NOTIFICATION_PREFS,
      existingNotifications: first.map((n) => ({ id: n.id, createdAt: n.createdAt })),
      nowIso: tenMinsLater,
    });
    assert.equal(repeat.length, 0);

    // Paused preferences emit 0 notifications
    const paused = evaluateSmartAdvisorNotifications({
      recommendation: report.recommendation,
      waterLoss: report.waterLoss,
      energyAnalytics: report.energyAnalytics,
      sensorLiveAndFresh: true,
      weatherLive: true,
      soilMoisturePercent: 16,
      preferences: { ...DEFAULT_ADVISOR_NOTIFICATION_PREFS, paused: true },
      nowIso: NOW_ISO,
    });
    assert.equal(paused.length, 0);

    // Stale sensor & simulated water/energy telemetry must emit 0 alerts
    const simOrStale = evaluateSmartAdvisorNotifications({
      recommendation: report.recommendation,
      waterLoss: { ...report.waterLoss, isSimulated: true },
      energyAnalytics: { ...report.energyAnalytics, isSimulated: true, dataBasis: 'estimated' },
      sensorLiveAndFresh: false,
      weatherLive: false,
      soilMoisturePercent: 16,
      nowIso: NOW_ISO,
    });
    assert.equal(simOrStale.length, 0);
  });
});
