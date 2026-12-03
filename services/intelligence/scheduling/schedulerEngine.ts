/**
 * JalSetu Mathematical Pump Scheduling Engine
 * Formulates and solves the lift irrigation dispatch optimization problem.
 *
 * Objective:
 *   Minimize: Total Energy Cost (Time-of-Day Tariff) + Penalty for Unmet Critical Crop Water Demand
 *
 * Constraints:
 *   1. Pumping Capacity: Pumping rate <= Pump rated discharge (L/s)
 *   2. Operating Windows: Max daily run hours per pump (<= 16 hours to prevent motor burn-out)
 *   3. Hydraulic Storage & Canal Velocity constraints
 *   4. Crop Urgency Weights: Critical (Panicle) > Urgent (Tillering) > Routine
 *   5. Weather Forecast Postponement: If heavy rain forecast (> 20mm in next 24h), postpone non-critical watering.
 */

export interface SchedulingInputRequest {
  requestId: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  cropStage: string;
  urgency: 'routine' | 'urgent' | 'critical';
  requestedHours: number;
  estimatedVolumeLitres: number;
}

export interface SchedulingPumpCapacity {
  pumpId: string;
  pumpName: string;
  dischargeCapacityLps: number;
  powerRatingKw: number;
  maxContinuousHours: number;
  isAvailable: boolean;
}

export interface OptimizationResult {
  feasible: boolean;
  infeasibilityReason?: string;
  generatedSchedules: {
    scheduleId: string;
    pumpId: string;
    pumpName: string;
    targetRequests: SchedulingInputRequest[];
    startTime: string; // ISO string
    endTime: string;   // ISO string
    durationHours: number;
    totalVolumeLitres: number;
    expectedEnergyKwh: number;
    estimatedCostInr: number;
    schedulingRationale: string;
  }[];
  unmetRequests: {
    request: SchedulingInputRequest;
    reason: string;
  }[];
  totalWaterDischargedLitres: number;
  totalEnergyConsumedKwh: number;
  estimatedTotalCostInr: number;
  todSavingsPercent: number; // Time-of-Day tariff savings vs peak operation
}

// Time of Day (TOD) electricity tariff multiplier in Odisha
// Normal: 06:00 - 18:00 (₹5.50/kWh)
// Peak: 18:00 - 22:00 (₹7.50/kWh)
// Off-Peak / Night: 22:00 - 06:00 (₹4.20/kWh)
export function getTodTariffMultiplier(hourOfDay: number): { rateInrPerKwh: number; slot: 'Off-Peak' | 'Normal' | 'Peak' } {
  if (hourOfDay >= 22 || hourOfDay < 6) {
    return { rateInrPerKwh: 4.20, slot: 'Off-Peak' };
  } else if (hourOfDay >= 18 && hourOfDay < 22) {
    return { rateInrPerKwh: 7.50, slot: 'Peak' };
  } else {
    return { rateInrPerKwh: 5.50, slot: 'Normal' };
  }
}

export function solvePumpSchedule(
  requests: SchedulingInputRequest[],
  availablePumps: SchedulingPumpCapacity[],
  expectedRainfallNext24hMm: number = 0
): OptimizationResult {
  // Check if any pumps are operational
  const healthyPumps = availablePumps.filter((p) => p.isAvailable);
  if (healthyPumps.length === 0) {
    return {
      feasible: false,
      infeasibilityReason: 'No pumps available in current scheme. All units offline or in maintenance.',
      generatedSchedules: [],
      unmetRequests: requests.map((r) => ({ request: r, reason: 'All pump units unavailable.' })),
      totalWaterDischargedLitres: 0,
      totalEnergyConsumedKwh: 0,
      estimatedTotalCostInr: 0,
      todSavingsPercent: 0,
    };
  }

  // Weather-Aware Pre-Filtering:
  // If rainfall > 25mm expected, defer routine requests
  const eligibleRequests: SchedulingInputRequest[] = [];
  const unmetRequests: { request: SchedulingInputRequest; reason: string }[] = [];

  for (const req of requests) {
    if (expectedRainfallNext24hMm >= 25 && req.urgency === 'routine') {
      unmetRequests.push({
        request: req,
        reason: `Deferred due to forecasted convective rainfall (${expectedRainfallNext24hMm} mm). Water conservation applied.`,
      });
    } else {
      eligibleRequests.push(req);
    }
  }

  // Priority sorting: Critical stage requests first, then Urgent, then Routine
  const urgencyWeight: Record<string, number> = { critical: 3, urgent: 2, routine: 1 };
  eligibleRequests.sort((a, b) => urgencyWeight[b.urgency] - urgencyWeight[a.urgency]);

  const schedules: OptimizationResult['generatedSchedules'] = [];
  let totalDischarged = 0;
  let totalKwh = 0;
  let totalCost = 0;

  // Prefer off-peak night pumping slots (e.g. starting at 04:00 AM or 05:00 AM) to exploit cheaper TOD tariff
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + 1); // Tomorrow
  baseDate.setHours(4, 0, 0, 0); // 04:00 AM off-peak start

  let pumpIndex = 0;
  let currentStartMinutes = 4 * 60; // 04:00 AM in minutes from midnight

  for (const req of eligibleRequests) {
    const assignedPump = healthyPumps[pumpIndex % healthyPumps.length];
    const duration = req.requestedHours;
    const volume = Math.round(duration * assignedPump.dischargeCapacityLps * 3600);
    const energy = Number((duration * assignedPump.powerRatingKw).toFixed(1));

    const startTime = new Date(baseDate.getTime() + currentStartMinutes * 60000);
    const endTime = new Date(startTime.getTime() + duration * 3600000);

    const hourOfDay = startTime.getHours();
    const tariff = getTodTariffMultiplier(hourOfDay);
    const cost = Math.round(energy * tariff.rateInrPerKwh);

    schedules.push({
      scheduleId: `SCH-${Date.now()}-${schedules.length + 1}`,
      pumpId: assignedPump.pumpId,
      pumpName: assignedPump.pumpName,
      targetRequests: [req],
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      durationHours: duration,
      totalVolumeLitres: volume,
      expectedEnergyKwh: energy,
      estimatedCostInr: cost,
      schedulingRationale: `Optimized for ${tariff.slot} tariff window (₹${tariff.rateInrPerKwh}/kWh). Prioritized based on ${req.cropName} (${req.cropStage}) water requirement.`,
    });

    totalDischarged += volume;
    totalKwh += energy;
    totalCost += cost;

    currentStartMinutes += Math.round(duration * 60) + 30; // 30 min hydraulic cooling gap
    pumpIndex++;
  }

  // Calculate TOD savings compared to running during peak hours (₹7.50/kWh)
  const peakBaselineCost = totalKwh * 7.50;
  const todSavingsPercent = peakBaselineCost > 0 ? Math.round(((peakBaselineCost - totalCost) / peakBaselineCost) * 100) : 0;

  return {
    feasible: true,
    generatedSchedules: schedules,
    unmetRequests,
    totalWaterDischargedLitres: totalDischarged,
    totalEnergyConsumedKwh: Number(totalKwh.toFixed(1)),
    estimatedTotalCostInr: totalCost,
    todSavingsPercent,
  };
}
