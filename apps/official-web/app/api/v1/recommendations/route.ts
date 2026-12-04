import { NextRequest, NextResponse } from 'next/server';
import {
  evaluateIrrigationRecommendation,
  explainRecommendationBilingual,
  IRRIGATION_ENGINE_RULE_VERSION,
  type IrrigationEngineInput,
} from '@shared/irrigation-engine/index.ts';
import { supabaseAdmin } from '@/features/supabase/serverAdmin';

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function validateAndParsePayload(
  raw: unknown
): { ok: true; input: IrrigationEngineInput } | { ok: false; errors: string[] } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Request body must be a JSON object.'] };
  }

  const body = raw as Record<string, unknown>;
  const errors: string[] = [];

  if (!isNonEmptyString(body.farmerId)) errors.push('farmerId (non-empty string) is required.');
  if (!isNonEmptyString(body.farmId)) errors.push('farmId (non-empty string) is required.');
  if (!isNonEmptyString(body.plotId)) errors.push('plotId (non-empty string) is required.');
  if (!isNonEmptyString(body.district)) errors.push('district (non-empty string) is required.');
  if (!isNonEmptyString(body.soilType)) errors.push('soilType (non-empty string) is required.');
  if (!isNonEmptyString(body.sowingDate) || Number.isNaN(Date.parse(body.sowingDate))) {
    errors.push('sowingDate (valid ISO YYYY-MM-DD string) is required.');
  }
  if (
    typeof body.plotAreaAcres !== 'number' ||
    !Number.isFinite(body.plotAreaAcres) ||
    body.plotAreaAcres <= 0
  ) {
    errors.push('plotAreaAcres (positive finite number) is required.');
  }

  if (
    body.soilMoisturePercent !== undefined &&
    body.soilMoisturePercent !== null &&
    (typeof body.soilMoisturePercent !== 'number' || !Number.isFinite(body.soilMoisturePercent))
  ) {
    errors.push('soilMoisturePercent must be a finite number or null.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    input: {
      farmerId: (body.farmerId as string).trim(),
      farmId: (body.farmId as string).trim(),
      plotId: (body.plotId as string).trim(),
      district: (body.district as string).trim(),
      block: isNonEmptyString(body.block) ? body.block.trim() : undefined,
      plotAreaAcres: body.plotAreaAcres as number,
      soilType: (body.soilType as string).trim(),
      cropId: isNonEmptyString(body.cropId) ? body.cropId.trim() : undefined,
      cropName: isNonEmptyString(body.cropName) ? body.cropName.trim() : undefined,
      cropVariety: isNonEmptyString(body.cropVariety) ? body.cropVariety.trim() : undefined,
      sowingDate: (body.sowingDate as string).trim(),
      currentDateIso: isNonEmptyString(body.currentDateIso) ? body.currentDateIso.trim() : undefined,
      lastIrrigationAtIso: isNonEmptyString(body.lastIrrigationAtIso)
        ? body.lastIrrigationAtIso.trim()
        : null,
      soilMoisturePercent:
        typeof body.soilMoisturePercent === 'number' ? body.soilMoisturePercent : null,
      soilMoistureRecordedAtIso: isNonEmptyString(body.soilMoistureRecordedAtIso)
        ? body.soilMoistureRecordedAtIso.trim()
        : null,
      soilTemperatureC:
        typeof body.soilTemperatureC === 'number' && Number.isFinite(body.soilTemperatureC)
          ? body.soilTemperatureC
          : null,
      recentRainfallMm:
        typeof body.recentRainfallMm === 'number' && Number.isFinite(body.recentRainfallMm)
          ? body.recentRainfallMm
          : null,
      forecastRainfall24hMm:
        typeof body.forecastRainfall24hMm === 'number' && Number.isFinite(body.forecastRainfall24hMm)
          ? body.forecastRainfall24hMm
          : null,
      forecastPrecipitationProbPct:
        typeof body.forecastPrecipitationProbPct === 'number' &&
        Number.isFinite(body.forecastPrecipitationProbPct)
          ? body.forecastPrecipitationProbPct
          : null,
      et0MmPerDay:
        typeof body.et0MmPerDay === 'number' && Number.isFinite(body.et0MmPerDay)
          ? body.et0MmPerDay
          : null,
      schemeId: isNonEmptyString(body.schemeId) ? body.schemeId.trim() : undefined,
      schemeName: isNonEmptyString(body.schemeName) ? body.schemeName.trim() : undefined,
      isMegaLiftScheme: Boolean(body.isMegaLiftScheme),
      availableWaterLitres:
        typeof body.availableWaterLitres === 'number' && Number.isFinite(body.availableWaterLitres)
          ? body.availableWaterLitres
          : null,
      electricityAvailable:
        typeof body.electricityAvailable === 'boolean' ? body.electricityAvailable : null,
      schemeOperatingHours:
        body.schemeOperatingHours && typeof body.schemeOperatingHours === 'object'
          ? (body.schemeOperatingHours as { startHour: number; endHour: number })
          : null,
      pumps: Array.isArray(body.pumps) ? (body.pumps as IrrigationEngineInput['pumps']) : null,
      existingSchedules: Array.isArray(body.existingSchedules)
        ? (body.existingSchedules as IrrigationEngineInput['existingSchedules'])
        : null,
      farmerUrgency:
        body.farmerUrgency === 'urgent' || body.farmerUrgency === 'critical'
          ? body.farmerUrgency
          : 'routine',
      maxSensorStaleMinutes:
        typeof body.maxSensorStaleMinutes === 'number' &&
        Number.isFinite(body.maxSensorStaleMinutes)
          ? body.maxSensorStaleMinutes
          : undefined,
    },
  };
}

export async function GET() {
  return NextResponse.json({
    service: 'synjal-rule-based-irrigation-engine',
    ruleVersion: IRRIGATION_ENGINE_RULE_VERSION,
    aiDependencies: 'none',
    advisoryOnly: true,
    requiresAuthorityApproval: true,
  });
}

export async function POST(req: NextRequest) {
  try {
    // 1. Require authenticated bearer token (fail closed)
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized: Bearer token is required.' },
        { status: 401 }
      );
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: 'Server auth configuration unavailable (SUPABASE_SERVICE_ROLE_KEY missing).' },
        { status: 503 }
      );
    }

    const { data: userData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !userData?.user) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid or expired Supabase session token.' },
        { status: 401 }
      );
    }

    // 2. Validate request body strictly
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: 'Malformed JSON body.' }, { status: 400 });
    }

    const parsed = validateAndParsePayload(rawBody);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: 'Invalid recommendation input', details: parsed.errors },
        { status: 400 }
      );
    }

    // 3. Verify ownership or authority role in Supabase
    const authUser = userData.user;
    const userRole = String(authUser.app_metadata?.role || authUser.user_metadata?.role || 'farmer');
    const isAuthority = ['officer', 'admin', 'operator', 'authority'].includes(userRole);

    if (!isAuthority) {
      // Strictly verify the authenticated user owns this farmer profile (never trust client-supplied farmerId blindly)
      const { data: farmerRow } = await supabaseAdmin
        .from('farmer_profiles')
        .select('farmer_id, email, user_id')
        .eq('farmer_id', parsed.input.farmerId)
        .maybeSingle();

      const emailMatches =
        Boolean(farmerRow?.email && authUser.email) &&
        farmerRow!.email.toLowerCase() === authUser.email!.toLowerCase();
      const userMatches = Boolean(farmerRow?.user_id && farmerRow.user_id === authUser.id);

      if (!farmerRow || (!emailMatches && !userMatches)) {
        return NextResponse.json(
          { error: 'Forbidden: Authenticated user does not own the requested farmer profile.' },
          { status: 403 }
        );
      }
    }

    // 4. Execute deterministic rule-based irrigation decision engine
    const recommendation = evaluateIrrigationRecommendation(parsed.input);
    const explanation = explainRecommendationBilingual(recommendation);

    return NextResponse.json({
      recommendation,
      explanation,
      advisoryOnly: true,
      requiresAuthorityApproval: true,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
