/**
 * SYNJAL Rule-Based Irrigation Decision Engine Types
 * Deterministic, auditable, non-AI agricultural decision contracts.
 */

export type DecisionStatus =
  | 'IRRIGATION_REQUIRED'
  | 'NO_IRRIGATION_REQUIRED'
  | 'POSTPONE_AND_RECHECK'
  | 'MANUAL_REVIEW'
  | 'INSUFFICIENT_DATA'
  | 'INSUFFICIENT_AGRONOMIC_DATA';

export type RecommendationPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ConfidenceStatus =
  | 'SUFFICIENT_DATA'
  | 'PARTIAL_DATA_WARNING'
  | 'INSUFFICIENT_DATA';

export type RuleApprovalStatus = 'approved' | 'provisional_expert_review' | 'unverified';

export type ReasonCode =
  | 'SOIL_MOISTURE_BELOW_THRESHOLD'
  | 'SOIL_MOISTURE_ADEQUATE'
  | 'SOIL_SENSOR_MISSING'
  | 'SOIL_SENSOR_STALE'
  | 'SOIL_SENSOR_OUT_OF_RANGE'
  | 'CRITICAL_CROP_STAGE'
  | 'NORMAL_CROP_STAGE'
  | 'NO_IRRIGATION_MATURITY_STAGE'
  | 'MIN_INTERVAL_NOT_ELAPSED'
  | 'MAX_INTERVAL_EXCEEDED'
  | 'SUFFICIENT_EFFECTIVE_RAINFALL'
  | 'INSUFFICIENT_EFFECTIVE_RAINFALL'
  | 'CRITICAL_STAGE_RAIN_OVERRIDE_GUARD'
  | 'WEATHER_DATA_MISSING'
  | 'MISSING_ET0_USING_STAGE_DEPTH'
  | 'MISSING_CROP_CONFIGURATION'
  | 'MISSING_SOIL_CONFIGURATION'
  | 'PUMP_UNAVAILABLE'
  | 'WATER_SUPPLY_INSUFFICIENT'
  | 'PUMP_SCHEDULE_CONFLICT'
  | 'SOLAR_OFFPEAK_WINDOW_OPTIMAL'
  | 'LOW_FLAT_AGRI_TARIFF_APPLIED'
  | 'ADVISORY_ONLY_REQUIRES_APPROVAL';

export type OdishaDiscomCode = 'TPWODL' | 'TPCODL' | 'TPNODL' | 'TPSODL';

export interface SoilRule {
  soilType: string;
  aliases: string[];
  fieldCapacityPct: number; // % volumetric / calibrated sensor scale
  permanentWiltingPointPct: number;
  managementAllowedDepletion: number; // fraction 0..1
  drainageClass: 'poor' | 'moderate' | 'well';
  effectiveRainfallFactor: number; // 0..1
  source: string;
  approvalStatus: RuleApprovalStatus;
  effectiveDate: string;
  version: string;
  lastUpdatedBy: string;
}

export interface CropStageRule {
  stageName: string;
  startDay: number;
  endDay: number;
  kc: number;
  isCriticalStage: boolean;
  waterSensitivity: 'low' | 'moderate' | 'high' | 'critical';
  targetDepthMm: number;
  pondingTargetMm?: number; // Specific to flooded/wetland paddy
  minIntervalDays: number;
  maxIntervalDays: number;
  allowRainPostponement: boolean;
}

export interface CropRule {
  cropId: string;
  cropName: string;
  aliases: string[];
  season: 'Kharif' | 'Rabi' | 'Zaid';
  isPaddySystem: boolean;
  applicationEfficiency: number; // e.g. 0.70 surface lift / 0.85 pipe
  dowrWaterRateInrPerHaYr: number; // Gazette No. 494 Tables 10.3 / 10.4
  dowrRateReference: string;
  source: string;
  approvalStatus: RuleApprovalStatus;
  effectiveDate: string;
  version: string;
  lastUpdatedBy: string;
  stages: CropStageRule[];
}

export interface ExistingPumpSlot {
  pumpId: string;
  startTimeIso: string;
  endTimeIso: string;
}

export interface PumpInput {
  pumpId: string;
  pumpName: string;
  status: 'running' | 'idle' | 'fault' | 'maintenance' | 'offline';
  ratingKw: number;
  flowRateLps: number;
}

export interface IrrigationEngineInput {
  farmerId: string;
  farmId: string;
  plotId: string;
  district: string;
  block?: string;
  plotAreaAcres: number;
  soilType: string;
  cropId?: string;
  cropName?: string;
  cropVariety?: string;
  sowingDate: string; // YYYY-MM-DD
  currentDateIso?: string;
  lastIrrigationAtIso?: string | null;

  // IoT & Environment (null/undefined = missing; never fabricated)
  soilMoisturePercent?: number | null;
  soilMoistureRecordedAtIso?: string | null;
  soilTemperatureC?: number | null;
  recentRainfallMm?: number | null;
  forecastRainfall24hMm?: number | null;
  forecastPrecipitationProbPct?: number | null;
  et0MmPerDay?: number | null;

  // Infrastructure & Tariff Context
  schemeId?: string;
  schemeName?: string;
  isMegaLiftScheme?: boolean;
  availableWaterLitres?: number | null;
  electricityAvailable?: boolean | null;
  schemeOperatingHours?: { startHour: number; endHour: number } | null;
  pumps?: PumpInput[] | null;
  existingSchedules?: ExistingPumpSlot[] | null;
  farmerUrgency?: 'routine' | 'urgent' | 'critical';
  maxSensorStaleMinutes?: number;
}

export interface DiscomTariffConfig {
  discom: OdishaDiscomCode;
  discomName: string;
  headquarters: string;
  tariffOrderRef: string;
  effectiveFrom: string;
  ltIrrigationRateInrPerKwh: number; // OERC Sl. 3: 150 Paise = ₹1.50/kWh
  ltPromptRebatePerKwh: number; // OERC Sl. 3: 10 Paise = ₹0.10/kWh
  htIrrigationRateInrPerKvah: number; // OERC Sl. 15: 140 Paise = ₹1.40/kVAh
  megaLiftSolarRebateInrPerUnit: number; // OERC Clause (xxxii): ₹2.00/kVAh
  megaLiftNonSolarRebateInrPerUnit: number; // OERC Clause (xxxii): ₹1.00/kVAh
  solarHours: { startHour: number; endHour: number }; // 08:00 - 16:00
  peakHours: { startHour: number; endHour: number }; // 18:00 - 24:00
}

export interface IrrigationCostEstimate {
  discom: OdishaDiscomCode;
  discomName: string;
  tariffCategory: string;
  effectiveEnergyRateInrPerUnit: number;
  estimatedEnergyKwh: number;
  estimatedElectricityCostInr: number;
  solarWindowRateInrPerUnit: number;
  peakOrStandardRateInrPerUnit: number;
  estimatedSavingsInr: number;
  dowrCropWaterRateInrPerHaYr: number;
  estimatedPlotSeasonalWaterFeeInr: number;
  recommendedOperatingWindow: string;
}

export interface RuleBasedRecommendation {
  recommendationId: string;
  plotId: string;
  farmerId: string;
  decision: DecisionStatus;
  priority: RecommendationPriority;
  priorityScore: number; // 0..100
  estimatedWaterRequirementM3: number | null;
  estimatedWaterRequirementLitres: number | null;
  netRequirementMm: number | null;
  grossRequirementMm: number | null;
  actualMeasuredDeliveryM3: number | null;
  recommendedTime: string | null;
  reasonCodes: ReasonCode[];
  warnings: string[];
  dataQualitySufficient: boolean;
  isVerifiedAgronomicRule: boolean;
  advisoryOnly: true;
  requiresAuthorityApproval: true;
  ruleVersion: string;
  confidenceStatus: ConfidenceStatus;
  costEstimate: IrrigationCostEstimate | null;
  inputSnapshot: Record<string, unknown>;
  calculationDetails: {
    soil?: Record<string, unknown>;
    cropStage?: Record<string, unknown>;
    rainfall?: Record<string, unknown>;
    waterRequirement?: Record<string, unknown>;
    priority?: Record<string, unknown>;
    scheduling?: Record<string, unknown>;
    tariff?: IrrigationCostEstimate;
  };
  generatedAt: string;
}
