import type {
  ExistingPumpSlot,
  PumpInput,
  ReasonCode,
} from '../irrigation-engine.types.ts';

export interface PumpSchedulingEvaluation {
  feasible: boolean;
  selectedPump: PumpInput | null;
  recommendedStartIso: string | null;
  recommendedEndIso: string | null;
  durationHours: number | null;
  reasonCodes: ReasonCode[];
  notes: string;
}

export function evaluateFeasiblePumpSlot(params: {
  grossRequirementLitres: number;
  pumps?: PumpInput[] | null;
  existingSchedules?: ExistingPumpSlot[] | null;
  availableWaterLitres?: number | null;
  electricityAvailable?: boolean | null;
  schemeOperatingHours?: { startHour: number; endHour: number } | null;
  preferredSolarHours?: { startHour: number; endHour: number };
  referenceDateIso?: string;
}): PumpSchedulingEvaluation {
  const reasonCodes: ReasonCode[] = [];

  if (params.electricityAvailable === false) {
    reasonCodes.push('PUMP_UNAVAILABLE');
    return {
      feasible: false,
      selectedPump: null,
      recommendedStartIso: null,
      recommendedEndIso: null,
      durationHours: null,
      reasonCodes,
      notes: 'Grid electricity supply is marked unavailable for this scheme.',
    };
  }

  if (
    params.availableWaterLitres !== null &&
    params.availableWaterLitres !== undefined &&
    params.availableWaterLitres < params.grossRequirementLitres
  ) {
    reasonCodes.push('WATER_SUPPLY_INSUFFICIENT');
    return {
      feasible: false,
      selectedPump: null,
      recommendedStartIso: null,
      recommendedEndIso: null,
      durationHours: null,
      reasonCodes,
      notes: `Available scheme supply (${params.availableWaterLitres.toLocaleString('en-IN')} L) is below gross plot demand (${params.grossRequirementLitres.toLocaleString('en-IN')} L).`,
    };
  }

  const pumps = params.pumps || [];
  if (pumps.length === 0) {
    return {
      feasible: false,
      selectedPump: null,
      recommendedStartIso: null,
      recommendedEndIso: null,
      durationHours: null,
      reasonCodes: [],
      notes: 'Pump fleet metadata unavailable; advisory generated without automatic slot lock.',
    };
  }

  // Only 'idle' or 'running' pumps are operational; 'fault', 'maintenance', 'offline' are unavailable
  const healthyPumps = pumps.filter((p) => p.status === 'idle' || p.status === 'running');
  if (healthyPumps.length === 0) {
    reasonCodes.push('PUMP_UNAVAILABLE');
    return {
      feasible: false,
      selectedPump: null,
      recommendedStartIso: null,
      recommendedEndIso: null,
      durationHours: null,
      reasonCodes,
      notes: 'All scheme pumps are currently faulted, under maintenance, or offline.',
    };
  }

  const selectedPump = healthyPumps[0];
  const durationHours = Number(
    Math.max(0.5, params.grossRequirementLitres / (Math.max(1, selectedPump.flowRateLps) * 3600)).toFixed(2)
  );
  const durationMs = durationHours * 3600 * 1000;

  const baseDate = params.referenceDateIso ? new Date(params.referenceDateIso) : new Date();
  const opHours = params.schemeOperatingHours || { startHour: 6, endHour: 22 };
  const solarStart = params.preferredSolarHours?.startHour ?? 8;
  const candidateStartHour = Math.max(opHours.startHour, solarStart);

  // Try candidate hours inside operating window so we never double-book or exceed operating hours
  const existing = params.existingSchedules || [];
  let chosenStart: Date | null = null;
  let chosenEnd: Date | null = null;

  for (let h = candidateStartHour; h + durationHours <= opHours.endHour; h++) {
    const start = new Date(baseDate);
    start.setHours(h, 0, 0, 0);
    if (start.getTime() < baseDate.getTime()) {
      start.setDate(start.getDate() + 1);
    }
    const end = new Date(start.getTime() + durationMs);

    const overlaps = existing.some((slot) => {
      if (slot.pumpId !== selectedPump.pumpId) return false;
      const sMs = Date.parse(slot.startTimeIso);
      const eMs = Date.parse(slot.endTimeIso);
      return start.getTime() < eMs && end.getTime() > sMs;
    });

    if (!overlaps) {
      chosenStart = start;
      chosenEnd = end;
      break;
    }
  }

  if (!chosenStart || !chosenEnd) {
    reasonCodes.push('PUMP_SCHEDULE_CONFLICT');
    return {
      feasible: false,
      selectedPump,
      recommendedStartIso: null,
      recommendedEndIso: null,
      durationHours,
      reasonCodes,
      notes: 'No conflict-free slot available within configured scheme operating hours.',
    };
  }

  return {
    feasible: true,
    selectedPump,
    recommendedStartIso: chosenStart.toISOString(),
    recommendedEndIso: chosenEnd.toISOString(),
    durationHours,
    reasonCodes: ['SOLAR_OFFPEAK_WINDOW_OPTIMAL'],
    notes: `Proposed slot (${durationHours}h on ${selectedPump.pumpName}) in lowest-cost operating window.`,
  };
}
