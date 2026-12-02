/**
 * JalSetu Input Validation Schemas
 * Used across Mobile and Web applications for forms, onboarding, and API mutations
 */

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: Record<string, string>;
}

export function validateFarmerOnboarding(input: {
  fullName: string;
  mobile: string;
  districtId: string;
  blockId: string;
  gramPanchayat: string;
  village: string;
  farmName: string;
  totalAreaAcres: number | string;
  cropId: string;
  sowingDate: string;
  associatedSchemeId: string;
}): ValidationResult<typeof input> {
  const errors: Record<string, string> = {};

  if (!input.fullName || input.fullName.trim().length < 3) {
    errors.fullName = 'Full name must be at least 3 characters.';
  }

  const cleanMobile = (input.mobile || '').replace(/\D/g, '');
  if (cleanMobile.length !== 10) {
    errors.mobile = 'Enter a valid 10-digit mobile number.';
  }

  if (!input.districtId) errors.districtId = 'Please select your District.';
  if (!input.blockId) errors.blockId = 'Please select your Block.';
  if (!input.gramPanchayat) errors.gramPanchayat = 'Please select your Gram Panchayat.';
  if (!input.village || input.village.trim().length < 2) errors.village = 'Enter your Village name.';

  const area = Number(input.totalAreaAcres);
  if (isNaN(area) || area <= 0 || area > 500) {
    errors.totalAreaAcres = 'Enter a valid land area between 0.1 and 500 acres.';
  }

  if (!input.cropId) errors.cropId = 'Please select a registered crop.';
  if (!input.sowingDate) errors.sowingDate = 'Please select sowing date.';
  if (!input.associatedSchemeId) errors.associatedSchemeId = 'Please select the associated lift scheme.';

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: input };
}

export function validateIrrigationRequest(input: {
  farmerId: string;
  farmId: string;
  plotId: string;
  requestedHours: number;
  urgency: 'routine' | 'urgent' | 'critical';
  notes?: string;
}): ValidationResult<typeof input> {
  const errors: Record<string, string> = {};

  if (!input.farmerId) errors.farmerId = 'Farmer ID is required.';
  if (!input.farmId) errors.farmId = 'Farm is required.';
  if (!input.plotId) errors.plotId = 'Plot is required.';

  if (!input.requestedHours || input.requestedHours < 0.5 || input.requestedHours > 24) {
    errors.requestedHours = 'Requested watering duration must be between 0.5 and 24 hours.';
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: input };
}

export function validateOfficerDecision(input: {
  requestId: string;
  decision: 'approve' | 'reject';
  decisionReason: string;
  allocatedHours?: number;
}): ValidationResult<typeof input> {
  const errors: Record<string, string> = {};

  if (!input.requestId) errors.requestId = 'Request ID is required.';

  if (input.decision === 'reject') {
    if (!input.decisionReason || input.decisionReason.trim().length < 10) {
      errors.decisionReason = 'A mandatory explanation of at least 10 characters is required for rejection.';
    }
  }

  if (input.decision === 'approve') {
    if (!input.allocatedHours || input.allocatedHours <= 0) {
      errors.allocatedHours = 'Allocated hours must be greater than 0.';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: input };
}
