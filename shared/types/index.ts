/**
 * JalSetu Core Type Definitions
 * Shared across Farmer Mobile, Official Web, Edge Gateway, and Backend Services
 */

export type UserRole = 'farmer' | 'officer' | 'operator' | 'admin';

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';

export type RequestStatus =
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'scheduled'
  | 'fulfilled';

export type PumpStatus = 'running' | 'idle' | 'fault' | 'maintenance' | 'offline';

export type LanguageCode = 'en' | 'or'; // English or Odia

export interface UserSession {
  userId: string;
  email?: string;
  mobile?: string;
  role: UserRole;
  fullName: string;
  language: LanguageCode;
  onboardingCompleted: boolean;
  farmerId?: string; // e.g. JAL-OD-000001
  assignedDistrictId?: string;
  assignedBlockId?: string;
  assignedSchemeIds?: string[];
  assignedPumpIds?: string[];
}

export interface FarmerProfile {
  id: string; // internal UUID
  farmerId: string; // Official unique ID, e.g. JAL-OD-000001
  userId: string;
  fullName: string;
  mobile: string;
  email?: string;
  address: string;
  districtId: string;
  districtName: string;
  blockId: string;
  blockName: string;
  gramPanchayat: string;
  village: string;
  verificationStatus: VerificationStatus;
  verificationNotes?: string;
  associatedSchemeId: string;
  createdAt: string;
  updatedAt: string;
}

export interface GeoCoordinate {
  latitude: number;
  longitude: number;
}

export interface PlotInfo {
  id: string;
  plotNumber: string;
  areaAcres: number;
  soilType: string;
  coordinates: GeoCoordinate;
  boundaryPolygon?: GeoCoordinate[];
}

export interface Farm {
  id: string;
  farmerId: string;
  name: string;
  totalAreaAcres: number;
  schemeId: string;
  schemeName: string;
  village: string;
  coordinates: GeoCoordinate;
  plots: PlotInfo[];
  createdAt: string;
}

export interface FarmCropRecord {
  id: string;
  farmId: string;
  plotId: string;
  farmerId: string;
  cropId: string;
  cropName: string;
  season: 'Kharif' | 'Rabi' | 'Zaid';
  sowingDate: string; // ISO date
  estimatedHarvestDate: string;
  currentStageName: string;
  currentStageDay: number;
  waterDemandLevel: 'low' | 'moderate' | 'high' | 'critical';
  recommendedDepthMm: number;
  active: boolean;
}

export interface IrrigationRequest {
  id: string;
  farmerId: string;
  farmerName: string;
  farmId: string;
  plotId: string;
  schemeId: string;
  requestCategory?: 'water' | 'electricity';
  appealDetails?: string;
  reviewNote?: string;
  escalationLevel?: number;
  escalatedToRole?: string;
  escalatedAt?: string;
  slaL1DueAt?: string;
  slaL2DueAt?: string;
  cropName: string;
  cropStage: string;
  requestedHours: number;
  estimatedVolumeLitres: number;
  urgency: 'routine' | 'urgent' | 'critical';
  notes?: string;
  status: RequestStatus;
  submittedAt: string;
  officerReview?: {
    officerId: string;
    officerName: string;
    reviewedAt: string;
    decisionReason: string;
    allocatedHours?: number;
    allocatedVolumeLitres?: number;
  };
  scheduledSlot?: {
    pumpId: string;
    startTime: string;
    endTime: string;
  };
}

export interface WaterAllocation {
  id: string;
  schemeId: string;
  farmerId: string;
  requestId: string;
  allocatedHours: number;
  allocatedVolumeLitres: number;
  approvedByOfficerId: string;
  validUntil: string;
  status: 'active' | 'utilized' | 'cancelled';
  createdAt: string;
}

export interface PumpSchedule {
  id: string;
  schemeId: string;
  pumpId: string;
  pumpName: string;
  villageName: string;
  targetFarmerIds: string[];
  startTime: string;
  endTime: string;
  plannedVolumeLitres: number;
  plannedEnergyKwh: number;
  approvedByOfficerId?: string;
  status: 'draft' | 'approved' | 'active' | 'completed' | 'cancelled';
  schedulingRationale: string;
  unmetDemandLitres?: number;
}

export interface PumpTelemetry {
  pumpId: string;
  timestamp: string;
  status: PumpStatus;
  currentAmps: number;
  voltageVolts: number;
  powerKw: number;
  powerFactor: number;
  flowRateLps: number;
  deliveryPressureBar: number;
  motorTempCelsius: number;
  vibrationMmPerSec: number;
  cumulativeEnergyKwh: number;
  cumulativeHours: number;
  isSimulated: boolean;
}

export interface PumpHealthReport {
  pumpId: string;
  pumpName: string;
  schemeId: string;
  healthScore: number; // 0 - 100
  status: 'healthy' | 'warning' | 'critical' | 'maintenance_due';
  anomaliesDetected: string[];
  explanation: string;
  lastMaintenanceDate: string;
  nextScheduledMaintenance: string;
  dataClassification: 'measured' | 'estimated' | 'simulated';
}

export interface SatelliteObservation {
  id: string;
  farmId: string;
  satellite: 'Sentinel-2' | 'Landsat-8';
  observationDate: string; // ISO date
  cloudCoverPercent: number;
  isCloudMasked: boolean;
  ndvi: number; // -1.0 to 1.0 (typical vegetation 0.2 to 0.8)
  ndwi: number; // -1.0 to 1.0 (water index)
  evi: number;  // Enhanced Vegetation Index
  vegetationCondition: 'excellent' | 'normal' | 'stressed' | 'critical';
  confidenceScore: number; // 0.0 - 1.0
  historicalDeltaPercent: number; // change from 15-day baseline
  notes: string;
  dataClassification: 'satellite_derived_estimate';
}

export interface WeatherForecastDay {
  date: string;
  maxTempC: number;
  minTempC: number;
  humidityPercent: number;
  rainfallMm: number;
  windSpeedKmh: number;
  weatherCondition: string;
  precipitationProbability: number;
}

export interface WeatherDataPayload {
  districtId: string;
  districtName: string;
  coordinates: GeoCoordinate;
  provider: 'India Meteorological Department (Adapter)' | 'Open-Meteo Agro';
  lastUpdated: string;
  forecast: WeatherForecastDay[];
  irrigationAdvisory: {
    recommendation: 'proceed' | 'postpone' | 'monitor';
    rationale: string;
    expectedRainfallWindow: string;
    confidence: 'high' | 'moderate' | 'low';
  };
}

export interface CycloneAlert {
  id: string;
  alertLevel: 'yellow' | 'orange' | 'red';
  title: string;
  odiaTitle: string;
  issuedAt: string;
  affectedDistricts: string[];
  affectedSchemes: string[];
  expectedWindSpeedKmh: number;
  expectedRainfallMm: number;
  safetyChecklist: string[];
  pumpShutdownRecommended: boolean;
  status: 'active' | 'resolved';
}

export interface WaterEnergyAudit {
  id: string;
  schemeId: string;
  schemeName: string;
  periodStart: string;
  periodEnd: string;
  waterPumpedLitres: number;
  waterDeliveredLitres: number;
  unaccountedWaterLitres: number;
  energyConsumedKwh: number;
  electricityCostInr: number;
  pumpOperatingHours: number;
  // Main metric: kWh per 1,000 Litres
  energyIntensityKwhPer1000L: number;
  deliveredEnergyIntensityKwhPer1000L: number;
  lossPercentage: number;
  historicalTrend: 'improving' | 'stable' | 'deteriorating';
  auditClassification: 'measured' | 'calculated' | 'estimated' | 'simulated';
  notes: string;
}

export interface SchemeHealthScore {
  schemeId: string;
  schemeName: string;
  districtName: string;
  overallScore: number; // 0 - 100
  rating: 'A (Excellent)' | 'B (Satisfactory)' | 'C (Needs Attention)' | 'D (Critical)';
  scoreBreakdown: {
    pumpAvailability: number;       // out of 25
    energyEfficiency: number;       // out of 25
    distributionEfficiency: number; // out of 25
    requestFulfilment: number;      // out of 25
  };
  waterSavedLitres: number;
  energySavedKwh: number;
  moneySavedInr: number;
  co2AvoidedKg: number;
  savingsBaseline: string; // e.g. "Compared to 2024 unoptimized fixed-schedule operation"
  savingsClassification: 'measured' | 'estimated' | 'projected' | 'demo';
}

export interface NotificationItem {
  id: string;
  recipientUserId: string;
  recipientRole: UserRole;
  title: string;
  odiaTitle?: string;
  message: string;
  odiaMessage?: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  createdAt: string;
  read: boolean;
  linkAction?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorUserId: string;
  actorRole: UserRole;
  actorName: string;
  action: string;
  targetEntity: string;
  targetId: string;
  details: Record<string, unknown>;
  ipAddress?: string;
}
