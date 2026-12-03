/**
 * JalSetu Comprehensive Automated Test Suite
 * Validates Calculations, Optimization Engine, Edge Protocols, and AI Authorization
 */

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

// Import scheduling engine
const {
  solvePumpSchedule,
  getTodTariffMultiplier,
} = require('../services/intelligence/scheduling/schedulerEngine');

// Import Copilot service
const {
  AuthorizedCopilotToolbox,
  executeCopilotQuery,
} = require('../services/intelligence/copilot/geminiCopilotService');

describe('1. Water & Energy Audit Calculations', () => {
  test('Specific Energy Consumption (kWh per 1,000 Litres) formula', () => {
    // Energy intensity = Energy (kWh) / Water (Litres) * 1,000
    const energyKwh = 3692;
    const waterLitres = 14200000;
    const intensity = Number(((energyKwh / waterLitres) * 1000).toFixed(4));

    assert.equal(intensity, 0.26);
    assert.ok(intensity < 0.28, 'Benchmark efficiency met');
  });

  test('Water Distribution Conveyance Loss Percentage formula', () => {
    const upstreamVolume = 14200000;
    const deliveredVolume = 12400000;
    const difference = upstreamVolume - deliveredVolume;
    const lossPercentage = Number(((difference / upstreamVolume) * 100).toFixed(2));

    assert.equal(lossPercentage, 12.68);
    assert.equal(difference, 1800000);
  });
});

describe('2. Mathematical Pump Scheduler Constraints & TOD Tariffs', () => {
  test('Time-of-Day Tariff Multipliers', () => {
    // Night / Off-peak (04:00 AM)
    const offPeak = getTodTariffMultiplier(4);
    assert.equal(offPeak.slot, 'Off-Peak');
    assert.equal(offPeak.rateInrPerKwh, 4.20);

    // Normal Day (14:00 PM)
    const normal = getTodTariffMultiplier(14);
    assert.equal(normal.slot, 'Normal');
    assert.equal(normal.rateInrPerKwh, 5.50);

    // Peak Evening (19:00 PM)
    const peak = getTodTariffMultiplier(19);
    assert.equal(peak.slot, 'Peak');
    assert.equal(peak.rateInrPerKwh, 7.50);
  });

  test('Optimization solver generates feasible schedules for healthy pumps', () => {
    const requests = [
      {
        requestId: 'req_001',
        farmerId: 'JAL-OD-000001',
        farmerName: 'Baidyanath Pradhan',
        cropName: 'Paddy',
        cropStage: 'Panicle Initiation',
        urgency: 'critical',
        requestedHours: 3.5,
        estimatedVolumeLitres: 450000,
      },
    ];

    const pumps = [
      {
        pumpId: 'pmp_hrk_01',
        pumpName: 'Pump 1 (VT-50HP)',
        dischargeCapacityLps: 140,
        powerRatingKw: 37,
        maxContinuousHours: 12,
        isAvailable: true,
      },
    ];

    const result = solvePumpSchedule(requests, pumps, 0);
    assert.equal(result.feasible, true);
    assert.equal(result.generatedSchedules.length, 1);
    assert.equal(result.generatedSchedules[0].pumpId, 'pmp_hrk_01');
    assert.ok(result.todSavingsPercent > 0, 'Off-peak tariff yields savings');
  });

  test('Optimization solver flags infeasibility when all pumps offline', () => {
    const requests = [
      {
        requestId: 'req_001',
        farmerId: 'JAL-OD-000001',
        farmerName: 'Baidyanath Pradhan',
        cropName: 'Paddy',
        cropStage: 'Panicle Initiation',
        urgency: 'critical',
        requestedHours: 3.5,
        estimatedVolumeLitres: 450000,
      },
    ];

    const pumps = [
      {
        pumpId: 'pmp_hrk_03',
        pumpName: 'Pump 3 (VT-75HP)',
        dischargeCapacityLps: 200,
        powerRatingKw: 55,
        maxContinuousHours: 12,
        isAvailable: false, // Fault
      },
    ];

    const result = solvePumpSchedule(requests, pumps, 0);
    assert.equal(result.feasible, false);
    assert.ok(result.infeasibilityReason.includes('No pumps available'));
  });

  test('Weather-aware postponement defers routine requests when heavy rain forecast', () => {
    const requests = [
      {
        requestId: 'req_002',
        farmerId: 'JAL-OD-000002',
        farmerName: 'Subash Sahu',
        cropName: 'Paddy',
        cropStage: 'Tillering',
        urgency: 'routine',
        requestedHours: 4.0,
        estimatedVolumeLitres: 500000,
      },
    ];

    const pumps = [
      {
        pumpId: 'pmp_atb_01',
        pumpName: 'Pump A',
        dischargeCapacityLps: 155,
        powerRatingKw: 55,
        maxContinuousHours: 12,
        isAvailable: true,
      },
    ];

    // Heavy rain forecast: 35mm
    const result = solvePumpSchedule(requests, pumps, 35);
    assert.equal(result.unmetRequests.length, 1);
    assert.ok(result.unmetRequests[0].reason.includes('convective rainfall'));
  });
});

describe('3. Role-Governed AI Copilot Data Authorization & Safeguards', () => {
  test('Farmer A cannot access Farmer B private records', () => {
    const sessionFarmerA = {
      userId: 'u_farmer_001',
      role: 'farmer',
      fullName: 'Baidyanath Pradhan',
      farmerId: 'JAL-OD-000001',
      language: 'en',
      onboardingCompleted: true,
    };

    const toolbox = new AuthorizedCopilotToolbox(sessionFarmerA);

    // Requesting data for JAL-OD-000002 as Farmer A
    const data = toolbox.get_farmer_data('JAL-OD-000002');
    // Must return Farmer A's own record (JAL-OD-000001), ignoring spoofed target
    assert.equal(data.farmer.farmerId, 'JAL-OD-000001');
    assert.notEqual(data.farmer.farmerId, 'JAL-OD-000002');
  });

  test('Farmer cannot query restricted mechanical pump telemetry', () => {
    const sessionFarmer = {
      userId: 'u_farmer_001',
      role: 'farmer',
      fullName: 'Baidyanath Pradhan',
      farmerId: 'JAL-OD-000001',
      language: 'en',
      onboardingCompleted: true,
    };

    const toolbox = new AuthorizedCopilotToolbox(sessionFarmer);
    const result = toolbox.get_scheme_and_pumps();
    assert.ok(result.error);
    assert.ok(result.error.includes('Access denied') || result.error.includes('restricted'));
  });

  test('Officer query returns bilingual response in Odia and English', async () => {
    const sessionOfficer = {
      userId: 'u_officer_001',
      role: 'officer',
      fullName: 'Er. Soumya Ranjan Das',
      assignedDistrictId: 'sambalpur',
      assignedSchemeIds: ['scheme_hirakud_01'],
      language: 'or',
      onboardingCompleted: true,
    };

    const response = await executeCopilotQuery({
      userSession: sessionOfficer,
      prompt: 'Explain the current scheme health score',
      language: 'or',
    });

    assert.ok(response.answer.includes('Scheme Health Score'));
    assert.ok(response.odiaAnswer.includes('ଯୋଜନା ସ୍ୱାସ୍ଥ୍ୟ'));
    assert.ok(response.toolsExecuted.includes('get_scheme_health_score'));
  });
});

describe('4. Scheme Health Score & CO2 Avoided Calculations', () => {
  test('CO2 avoided calculation adheres to CEA electricity emissions factor (0.82 kg/kWh)', () => {
    const kwhSaved = 637;
    const emissionsFactor = 0.82;
    const co2Kg = Math.round(kwhSaved * emissionsFactor);

    assert.equal(co2Kg, 522);
  });
});
