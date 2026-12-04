/**
 * SYNJAL Farmer Persistence Engine
 * Dual-layer persistence:
 *   1. Persistent On-Device Account Registry (never cleared on logout)
 *   2. Supabase Cloud Sync (farmer_profiles, farms, plots, farm_crops, irrigation_requests, notifications)
 * Zero hardcoded demo farmers or fake personal fallbacks.
 */

import * as FileSystem from 'expo-file-system';
import { supabaseMobile } from './supabase';
import type {
  FarmerProfile,
  Farm,
  FarmCropRecord,
  IrrigationRequest,
  NotificationItem,
} from '../shared/types';
import type { SupportedLanguage } from '../theme/i18n';
import {
  ODISHA_CROP_CALENDARS,
  ODISHA_LIFT_SCHEMES,
  getSchemesForDistrict,
} from '../shared/constants/odisha';

export interface MobileFarmerSession {
  farmerId: string; // e.g. JAL-OD-482910
  fullName: string;
  mobileNumber: string;
  email: string;
  address: string;
  district: string;
  block: string;
  gramPanchayat: string;
  village: string;
  associatedSchemeId: string;
  schemeName: string;
  language: SupportedLanguage;
  onboardingCompleted: boolean;
}

export interface PersistedFarmerAccount {
  session: MobileFarmerSession;
  farmerProfile: FarmerProfile;
  farm: Farm;
  crop: FarmCropRecord;
  requests: IrrigationRequest[];
  notifications: NotificationItem[];
  updatedAt: string;
}

const ACTIVE_SESSION_FILE = FileSystem.documentDirectory + 'synjal_active_session.json';
const ACCOUNTS_REGISTRY_FILE = FileSystem.documentDirectory + 'synjal_accounts_registry.json';

interface AccountsRegistry {
  byEmail: Record<string, PersistedFarmerAccount>;
  byFarmerId: Record<string, PersistedFarmerAccount>;
}

async function readAccountsRegistry(): Promise<AccountsRegistry> {
  try {
    const info = await FileSystem.getInfoAsync(ACCOUNTS_REGISTRY_FILE);
    if (!info.exists) {
      return { byEmail: {}, byFarmerId: {} };
    }
    const raw = await FileSystem.readAsStringAsync(ACCOUNTS_REGISTRY_FILE);
    const parsed = JSON.parse(raw) as AccountsRegistry;
    return {
      byEmail: parsed.byEmail || {},
      byFarmerId: parsed.byFarmerId || {},
    };
  } catch (err) {
    console.warn('Could not read local accounts registry:', err);
    return { byEmail: {}, byFarmerId: {} };
  }
}

async function writeAccountsRegistry(registry: AccountsRegistry): Promise<void> {
  try {
    await FileSystem.writeAsStringAsync(ACCOUNTS_REGISTRY_FILE, JSON.stringify(registry));
  } catch (err) {
    console.warn('Could not write local accounts registry:', err);
  }
}

export async function saveActiveSessionFile(account: PersistedFarmerAccount | null): Promise<void> {
  try {
    if (account) {
      await FileSystem.writeAsStringAsync(ACTIVE_SESSION_FILE, JSON.stringify(account));
    } else {
      const info = await FileSystem.getInfoAsync(ACTIVE_SESSION_FILE);
      if (info.exists) {
        await FileSystem.deleteAsync(ACTIVE_SESSION_FILE);
      }
    }
  } catch (err) {
    console.warn('Could not write active session file:', err);
  }
}

export async function loadActiveSessionFile(): Promise<PersistedFarmerAccount | null> {
  try {
    const info = await FileSystem.getInfoAsync(ACTIVE_SESSION_FILE);
    if (!info.exists) return null;
    const raw = await FileSystem.readAsStringAsync(ACTIVE_SESSION_FILE);
    const parsed = JSON.parse(raw) as PersistedFarmerAccount;
    if (parsed?.session?.farmerId) {
      return parsed;
    }
    return null;
  } catch (err) {
    console.warn('Could not load active session file:', err);
    return null;
  }
}

/**
 * Save or update a farmer's complete account in the persistent local registry
 * (survives logout & app restarts) and mirror to Supabase when reachable.
 */
export async function saveAccountEverywhere(account: PersistedFarmerAccount): Promise<{ cloudSynced: boolean }> {
  const updatedAccount: PersistedFarmerAccount = {
    ...account,
    updatedAt: new Date().toISOString(),
  };

  // 1. Always save to persistent on-device account database
  const registry = await readAccountsRegistry();
  const normalizedEmail = updatedAccount.session.email.trim().toLowerCase();
  const normalizedId = updatedAccount.session.farmerId.trim().toUpperCase();

  if (normalizedEmail) {
    registry.byEmail[normalizedEmail] = updatedAccount;
  }
  if (normalizedId) {
    registry.byFarmerId[normalizedId] = updatedAccount;
  }
  await writeAccountsRegistry(registry);

  // 2. Also attempt Supabase cloud upsert
  const cloudSynced = await syncAccountToSupabase(updatedAccount);
  return { cloudSynced };
}

/**
 * Resolve a registered account by Email or Farmer ID from Supabase or Local Registry.
 * NEVER fabricates or returns hardcoded demo farmers.
 */
export async function findRegisteredAccount(identifier: string): Promise<PersistedFarmerAccount | null> {
  const trimmed = identifier.trim();
  if (!trimmed) return null;

  const isEmail = trimmed.includes('@');
  const emailKey = trimmed.toLowerCase();
  const idKey = trimmed.toUpperCase();

  // 1. Try Supabase Cloud first so cross-device login stays fresh
  try {
    const cloudAccount = await fetchAccountFromSupabase(trimmed, isEmail);
    if (cloudAccount) {
      // Cache locally for offline resilience
      const registry = await readAccountsRegistry();
      if (cloudAccount.session.email) {
        registry.byEmail[cloudAccount.session.email.toLowerCase()] = cloudAccount;
      }
      registry.byFarmerId[cloudAccount.session.farmerId.toUpperCase()] = cloudAccount;
      await writeAccountsRegistry(registry);
      return cloudAccount;
    }
  } catch (err) {
    console.warn('Supabase lookup fallback to local registry:', err);
  }

  // 2. Fallback to persistent on-device registry
  const registry = await readAccountsRegistry();
  if (isEmail && registry.byEmail[emailKey]) {
    return registry.byEmail[emailKey];
  }
  if (registry.byFarmerId[idKey]) {
    return registry.byFarmerId[idKey];
  }

  // Also search by mobile number if entered
  const allAccounts = Object.values(registry.byFarmerId);
  const byMobile = allAccounts.find((a) => a.session.mobileNumber.trim() === trimmed);
  if (byMobile) return byMobile;

  return null;
}

/**
 * Sync full farmer account to Supabase relational tables
 */
async function syncAccountToSupabase(account: PersistedFarmerAccount): Promise<boolean> {
  try {
    const { session, farmerProfile, farm, crop, requests, notifications } = account;

    // 1. Register / authenticate user in Supabase Auth (populates Authentication -> Users)
    const cleanEmail = session.email.trim().toLowerCase();
    const derivedSecret = `Synjal#${session.farmerId}#Odisha2026`;
    let authUserId: string | null = null;

    if (cleanEmail) {
      try {
        const { data: signInData } = await supabaseMobile.auth.signInWithPassword({
          email: cleanEmail,
          password: derivedSecret,
        });
        if (signInData?.user?.id) {
          authUserId = signInData.user.id;
        } else {
          const { data: signUpData } = await supabaseMobile.auth.signUp({
            email: cleanEmail,
            password: derivedSecret,
            options: {
              data: {
                full_name: session.fullName,
                farmer_id: session.farmerId,
                mobile: session.mobileNumber,
                village: session.village,
                district: session.district,
                scheme_id: session.associatedSchemeId,
                scheme_name: session.schemeName,
                role: 'farmer',
              },
            },
          });
          if (signUpData?.user?.id) {
            authUserId = signUpData.user.id;
          }
        }
      } catch (authErr) {
        console.warn('Supabase Auth sync notice:', authErr);
      }
    }

    // 2. Sync user_profiles if authUserId exists
    let userProfileId: string | null = null;
    if (authUserId) {
      const { data: upData } = await supabaseMobile
        .from('user_profiles')
        .upsert(
          {
            auth_user_id: authUserId,
            email: cleanEmail,
            mobile: session.mobileNumber,
            full_name: session.fullName,
            role: 'farmer',
            language: session.language,
            onboarding_completed: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'email' }
        )
        .select('id')
        .single();
      if (upData?.id) userProfileId = upData.id;
    }

    // 3. Upsert farmer_profiles
    const { error: fpError } = await supabaseMobile.from('farmer_profiles').upsert(
      {
        farmer_id: session.farmerId,
        user_id: userProfileId,
        full_name: session.fullName,
        mobile: session.mobileNumber,
        email: cleanEmail,
        address: session.address || farmerProfile.address,
        district_id: session.district.toLowerCase(),
        district_name: session.district,
        block_id: session.block.toLowerCase(),
        block_name: session.block,
        gram_panchayat: session.gramPanchayat,
        village: session.village,
        verification_status: 'verified',
        associated_scheme_id: session.associatedSchemeId,
        scheme_name: session.schemeName,
        preferred_language: session.language,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'farmer_id' }
    );

    if (fpError) {
      console.warn('Supabase farmer_profiles upsert error:', fpError.message);
      return false;
    }

    // Check if farm exists for this farmer_id
    const { data: existingFarms } = await supabaseMobile
      .from('farms')
      .select('id')
      .eq('farmer_id', session.farmerId)
      .limit(1);

    let cloudFarmId: string | undefined = existingFarms?.[0]?.id;

    if (!cloudFarmId) {
      let { data: insertedFarm, error: farmErr } = await supabaseMobile
        .from('farms')
        .insert({
          farmer_id: session.farmerId,
          name: farm.name,
          total_area_acres: farm.totalAreaAcres,
          scheme_id: session.associatedSchemeId,
          village: session.village,
          latitude: farm.coordinates.latitude,
          longitude: farm.coordinates.longitude,
        })
        .select('id')
        .single();

      // If district programme scheme_id isn't seeded in public.schemes yet, retry with NULL FK cleanly
      if (farmErr) {
        const retryFarm = await supabaseMobile
          .from('farms')
          .insert({
            farmer_id: session.farmerId,
            name: farm.name,
            total_area_acres: farm.totalAreaAcres,
            scheme_id: null,
            village: session.village,
            latitude: farm.coordinates.latitude,
            longitude: farm.coordinates.longitude,
          })
          .select('id')
          .single();
        insertedFarm = retryFarm.data;
      }

      cloudFarmId = insertedFarm?.id;
    } else {
      await supabaseMobile
        .from('farms')
        .update({
          name: farm.name,
          total_area_acres: farm.totalAreaAcres,
          village: session.village,
          latitude: farm.coordinates.latitude,
          longitude: farm.coordinates.longitude,
        })
        .eq('id', cloudFarmId);
    }

    if (cloudFarmId) {
      const { data: existingPlots } = await supabaseMobile
        .from('plots')
        .select('id')
        .eq('farm_id', cloudFarmId)
        .limit(1);

      let cloudPlotId: string | undefined = existingPlots?.[0]?.id;

      if (!cloudPlotId && farm.plots.length > 0) {
        const { data: insertedPlots } = await supabaseMobile
          .from('plots')
          .insert(
            farm.plots.map((p) => ({
              farm_id: cloudFarmId,
              plot_number: p.plotNumber,
              area_acres: p.areaAcres,
              soil_type: p.soilType,
              latitude: p.coordinates.latitude,
              longitude: p.coordinates.longitude,
            }))
          )
          .select('id');
        cloudPlotId = insertedPlots?.[0]?.id;
      }

      if (cloudPlotId) {
        const { data: existingCrops } = await supabaseMobile
          .from('farm_crops')
          .select('id')
          .eq('farmer_id', session.farmerId)
          .limit(1);

        if (!existingCrops || existingCrops.length === 0) {
          await supabaseMobile.from('farm_crops').insert({
            farm_id: cloudFarmId,
            plot_id: cloudPlotId,
            farmer_id: session.farmerId,
            crop_id: crop.cropId,
            crop_name: crop.cropName,
            season: crop.season,
            sowing_date: crop.sowingDate,
            estimated_harvest_date: crop.estimatedHarvestDate,
            current_stage_name: crop.currentStageName,
            active: true,
          });
        }
      }
    }

    // Sync any irrigation requests & raised tickets
    for (const req of requests) {
      await supabaseMobile.from('irrigation_requests').upsert(
        {
          id: req.id,
          farmer_id: session.farmerId,
          farmer_name: session.fullName,
          scheme_id: session.associatedSchemeId,
          crop_name: req.cropName,
          crop_stage: req.cropStage,
          requested_hours: req.requestedHours > 0 ? req.requestedHours : 1,
          estimated_volume_litres: req.estimatedVolumeLitres,
          urgency: req.urgency,
          notes: req.notes || null,
          request_category: req.requestCategory || 'water',
          appeal_details: req.appealDetails || null,
          status: req.status,
          submitted_at: req.submittedAt,
        },
        { onConflict: 'id' }
      );
    }

    // Sync notifications
    for (const notif of notifications.slice(0, 15)) {
      await supabaseMobile.from('notifications').upsert(
        {
          id: notif.id,
          recipient_user_id: session.farmerId,
          recipient_role: 'farmer',
          title: notif.title,
          odia_title: notif.odiaTitle || null,
          message: notif.message,
          odia_message: notif.odiaMessage || null,
          type: notif.type,
          read: notif.read,
          created_at: notif.createdAt,
        },
        { onConflict: 'id' }
      );
    }

    return true;
  } catch (err) {
    console.warn('Supabase cloud sync error:', err);
    return false;
  }
}

/**
 * Race any Supabase call against a timeout so slow mobile networks never freeze UI buttons.
 */
async function withTimeout<T>(promiseLike: PromiseLike<T>, ms = 8000): Promise<T> {
  return await Promise.race([
    Promise.resolve(promiseLike),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Network request timed out')), ms)
    ),
  ]);
}

/**
 * Push a single irrigation request / raised ticket + notification immediately to Supabase
 * so it appears on the Admin & Official Web Portal right away.
 */
export async function pushNotificationToSupabase(
  farmerId: string,
  notif: NotificationItem
): Promise<boolean> {
  try {
    const res = await withTimeout(
      supabaseMobile.from('notifications').upsert(
        {
          id: notif.id,
          recipient_user_id: farmerId,
          recipient_role: 'farmer',
          title: notif.title,
          odia_title: notif.odiaTitle || null,
          message: notif.message,
          odia_message: notif.odiaMessage || null,
          type: notif.type,
          read: notif.read,
          created_at: notif.createdAt,
        },
        { onConflict: 'id' }
      ),
      6000
    );
    return !res.error;
  } catch {
    return false;
  }
}

export async function pushSingleRequestToSupabase(
  session: MobileFarmerSession,
  req: IrrigationRequest,
  notif?: NotificationItem,
  fallbackAccount?: PersistedFarmerAccount
): Promise<{ ok: boolean; error?: string }> {
  try {
    const payload = {
      id: req.id,
      farmer_id: session.farmerId,
      farmer_name: session.fullName,
      scheme_id: session.associatedSchemeId,
      crop_name: req.cropName,
      crop_stage: req.cropStage,
      requested_hours: req.requestedHours > 0 ? req.requestedHours : 1,
      estimated_volume_litres: req.estimatedVolumeLitres,
      urgency: req.urgency,
      notes: req.notes || null,
      request_category: req.requestCategory || 'water',
      appeal_details: req.appealDetails || null,
      status: req.status,
      submitted_at: req.submittedAt,
    };

    let { error: reqErr } = await withTimeout(
      supabaseMobile.from('irrigation_requests').upsert(payload, { onConflict: 'id' }),
      8000
    );

    // If farmer_profiles or district scheme_id wasn't seeded in Supabase yet, recover cleanly
    if (reqErr && fallbackAccount) {
      await withTimeout(syncAccountToSupabase(fallbackAccount), 9000);
      const retry = await withTimeout(
        supabaseMobile.from('irrigation_requests').upsert(payload, { onConflict: 'id' }),
        8000
      );
      reqErr = retry.error;
    }

    if (reqErr && String(reqErr.message || '').toLowerCase().includes('scheme')) {
      const retryNullScheme = await withTimeout(
        supabaseMobile
          .from('irrigation_requests')
          .upsert({ ...payload, scheme_id: null }, { onConflict: 'id' }),
        8000
      );
      reqErr = retryNullScheme.error;
    }

    if (reqErr) {
      console.warn('Direct request upsert notice:', reqErr.message);
      return { ok: false, error: reqErr.message };
    }

    if (notif) {
      await pushNotificationToSupabase(session.farmerId, notif);
    }

    return { ok: true };
  } catch (err: any) {
    const msg = err?.message || 'Cloud sync timed out';
    console.warn('Direct request cloud push failed:', msg);
    return { ok: false, error: msg };
  }
}

function mapSupabaseRequestRow(
  r: any,
  fallbackFarmId: string,
  fallbackPlotId: string,
  fallbackSchemeId: string
): IrrigationRequest {
  return {
    id: r.id,
    farmerId: r.farmer_id,
    farmerName: r.farmer_name,
    farmId: r.farm_id || fallbackFarmId,
    plotId: r.plot_id || fallbackPlotId,
    schemeId: r.scheme_id || fallbackSchemeId,
    requestCategory: r.request_category === 'electricity' ? 'electricity' : 'water',
    appealDetails: r.appeal_details || undefined,
    reviewNote: r.review_note || undefined,
    escalationLevel: typeof r.escalation_level === 'number' ? r.escalation_level : 0,
    escalatedToRole: r.escalated_to_role || undefined,
    escalatedAt: r.escalated_at || undefined,
    slaL1DueAt: r.sla_l1_due_at || undefined,
    slaL2DueAt: r.sla_l2_due_at || undefined,
    cropName: r.crop_name,
    cropStage: r.crop_stage,
    requestedHours: Number(r.requested_hours),
    estimatedVolumeLitres: Number(r.estimated_volume_litres),
    urgency: r.urgency || 'routine',
    notes: r.notes || undefined,
    status: r.status || 'submitted',
    submittedAt: r.submitted_at || new Date().toISOString(),
    officerReview:
      r.decision_reason || r.reviewed_at || r.review_note
        ? {
            officerId: r.authority_officer_id || r.officer_id || '',
            officerName: r.officer_name || 'Authority Officer',
            reviewedAt: r.reviewed_at || new Date().toISOString(),
            decisionReason: r.decision_reason || r.review_note || '',
            allocatedHours: r.allocated_hours ? Number(r.allocated_hours) : undefined,
            allocatedVolumeLitres: r.allocated_volume_litres
              ? Number(r.allocated_volume_litres)
              : undefined,
          }
        : undefined,
  };
}

function mapSupabaseNotificationRow(n: any): NotificationItem {
  return {
    id: n.id,
    recipientUserId: n.recipient_user_id,
    recipientRole: 'farmer',
    title: n.title,
    odiaTitle: n.odia_title,
    message: n.message,
    odiaMessage: n.odia_message,
    type: n.type || 'info',
    createdAt: n.created_at,
    read: Boolean(n.read),
  };
}

/**
 * Fetch latest request decisions, escalations & portal notifications from Supabase.
 */
export async function fetchLatestRequestsAndNotifications(
  farmerId: string,
  fallbackFarmId: string,
  fallbackPlotId: string,
  fallbackSchemeId: string
): Promise<{ requests: IrrigationRequest[] | null; notifications: NotificationItem[] | null }> {
  try {
    const [{ data: reqRows, error: reqErr }, { data: notifRows, error: notifErr }] =
      await withTimeout(
        Promise.all([
          supabaseMobile
            .from('irrigation_requests')
            .select('*')
            .eq('farmer_id', farmerId)
            .order('submitted_at', { ascending: false }),
          supabaseMobile
            .from('notifications')
            .select('*')
            .eq('recipient_user_id', farmerId)
            .order('created_at', { ascending: false }),
        ]),
        8000
      );

    const mappedRequests =
      !reqErr && Array.isArray(reqRows)
        ? reqRows.map((r: any) =>
            mapSupabaseRequestRow(r, fallbackFarmId, fallbackPlotId, fallbackSchemeId)
          )
        : null;

    const mappedNotifications =
      !notifErr && Array.isArray(notifRows)
        ? notifRows.map((n: any) => mapSupabaseNotificationRow(n))
        : null;

    return { requests: mappedRequests, notifications: mappedNotifications };
  } catch (err) {
    console.warn('Could not refresh requests/notifications from Supabase:', err);
    return { requests: null, notifications: null };
  }
}

/**
 * Fetch complete personalized farmer account from Supabase by email or farmerId
 */
async function fetchAccountFromSupabase(
  identifier: string,
  isEmail: boolean
): Promise<PersistedFarmerAccount | null> {
  const query = supabaseMobile.from('farmer_profiles').select('*');
  const { data: fpRows, error } = isEmail
    ? await query.ilike('email', identifier.trim()).limit(1)
    : await query.eq('farmer_id', identifier.trim().toUpperCase()).limit(1);

  if (error || !fpRows || fpRows.length === 0) {
    return null;
  }

  const fp = fpRows[0];
  const farmerId: string = fp.farmer_id;
  const districtSchemes = getSchemesForDistrict(fp.district_id || fp.district_name || '');
  const matchedDistrictScheme =
    districtSchemes.find((s) => s.id === fp.associated_scheme_id) ||
    ODISHA_LIFT_SCHEMES.find((s) => s.id === fp.associated_scheme_id) ||
    districtSchemes[0] ||
    ODISHA_LIFT_SCHEMES[0];

  const lang: SupportedLanguage = fp.preferred_language === 'or' ? 'or' : 'en';
  const districtDisplay =
    fp.district_name ||
    (fp.district_id ? fp.district_id.charAt(0).toUpperCase() + fp.district_id.slice(1) : '');
  const blockDisplay =
    fp.block_name ||
    (fp.block_id ? fp.block_id.charAt(0).toUpperCase() + fp.block_id.slice(1) : '');

  const session: MobileFarmerSession = {
    farmerId,
    fullName: fp.full_name,
    mobileNumber: fp.mobile,
    email: fp.email || identifier.trim().toLowerCase(),
    address: fp.address || '',
    district: districtDisplay,
    block: blockDisplay,
    gramPanchayat: fp.gram_panchayat || '',
    village: fp.village || '',
    associatedSchemeId: fp.associated_scheme_id || matchedDistrictScheme.id,
    schemeName: fp.scheme_name || matchedDistrictScheme.name,
    language: lang,
    onboardingCompleted: true,
  };

  const farmerProfile: FarmerProfile = {
    id: fp.id || `f_${farmerId}`,
    farmerId,
    userId: fp.user_id || `u_${farmerId}`,
    fullName: fp.full_name,
    mobile: fp.mobile,
    email: fp.email,
    address: fp.address,
    districtId: fp.district_id || '',
    districtName: districtDisplay,
    blockId: fp.block_id || '',
    blockName: blockDisplay,
    gramPanchayat: fp.gram_panchayat,
    village: fp.village,
    verificationStatus: fp.verification_status || 'verified',
    associatedSchemeId: session.associatedSchemeId,
    createdAt: fp.created_at || new Date().toISOString(),
    updatedAt: fp.updated_at || new Date().toISOString(),
  };

  // Fetch farms + plots
  const { data: farmRows } = await supabaseMobile
    .from('farms')
    .select('*')
    .eq('farmer_id', farmerId)
    .limit(1);

  const cloudFarm = farmRows?.[0];
  let plots = [
    {
      id: `plot_1_${farmerId}`,
      plotNumber: 'Plot 1',
      areaAcres: Number(cloudFarm?.total_area_acres || 1),
      soilType: 'Alluvial Loam',
      coordinates: {
        latitude: Number(cloudFarm?.latitude || 20.9517),
        longitude: Number(cloudFarm?.longitude || 85.0985),
      },
    },
  ];

  if (cloudFarm?.id) {
    const { data: plotRows } = await supabaseMobile
      .from('plots')
      .select('*')
      .eq('farm_id', cloudFarm.id);
    if (plotRows && plotRows.length > 0) {
      plots = plotRows.map((p: any) => ({
        id: p.id,
        plotNumber: p.plot_number,
        areaAcres: Number(p.area_acres),
        soilType: p.soil_type || 'Alluvial Loam',
        coordinates: {
          latitude: Number(p.latitude),
          longitude: Number(p.longitude),
        },
      }));
    }
  }

  const farm: Farm = {
    id: cloudFarm?.id || `farm_${farmerId.toLowerCase()}`,
    farmerId,
    name: cloudFarm?.name || `${fp.full_name}'s Farm`,
    totalAreaAcres: Number(cloudFarm?.total_area_acres || 1),
    schemeId: session.associatedSchemeId,
    schemeName: session.schemeName,
    village: cloudFarm?.village || fp.village,
    coordinates: {
      latitude: Number(cloudFarm?.latitude || 20.9517),
      longitude: Number(cloudFarm?.longitude || 85.0985),
    },
    plots,
    createdAt: cloudFarm?.created_at || new Date().toISOString(),
  };

  // Fetch crop
  const { data: cropRows } = await supabaseMobile
    .from('farm_crops')
    .select('*')
    .eq('farmer_id', farmerId)
    .limit(1);

  const cloudCrop = cropRows?.[0];
  const calDef =
    ODISHA_CROP_CALENDARS[cloudCrop?.crop_id || 'paddy_kharif'] ||
    ODISHA_CROP_CALENDARS.paddy_kharif;

  const computedStage = computeCropStageFromSowing(
    cloudCrop?.sowing_date || new Date().toISOString().slice(0, 10),
    calDef.cropId
  );

  const crop: FarmCropRecord = {
    id: cloudCrop?.id || `crop_${farmerId.toLowerCase()}`,
    farmId: farm.id,
    plotId: farm.plots[0]?.id || `plot_1_${farmerId}`,
    farmerId,
    cropId: calDef.cropId,
    cropName: cloudCrop?.crop_name || calDef.cropName,
    season: cloudCrop?.season || calDef.season,
    sowingDate: cloudCrop?.sowing_date || new Date().toISOString().slice(0, 10),
    estimatedHarvestDate:
      cloudCrop?.estimated_harvest_date ||
      new Date(Date.now() + calDef.durationDays * 86400000).toISOString().slice(0, 10),
    currentStageName: computedStage.stageName,
    currentStageDay: computedStage.daysSinceSowing,
    waterDemandLevel: computedStage.waterDemandLevel,
    recommendedDepthMm: computedStage.recommendedDepthMm,
    active: true,
  };

  // Fetch requests
  const { data: reqRows } = await supabaseMobile
    .from('irrigation_requests')
    .select('*')
    .eq('farmer_id', farmerId)
    .order('submitted_at', { ascending: false });

  const requests: IrrigationRequest[] = (reqRows || []).map((r: any) =>
    mapSupabaseRequestRow(
      r,
      farm.id,
      farm.plots[0]?.id || 'plot_1',
      session.associatedSchemeId
    )
  );

  // Fetch notifications
  const { data: notifRows } = await supabaseMobile
    .from('notifications')
    .select('*')
    .eq('recipient_user_id', farmerId)
    .order('created_at', { ascending: false });

  const notifications: NotificationItem[] = (notifRows || []).map((n: any) =>
    mapSupabaseNotificationRow(n)
  );

  return {
    session,
    farmerProfile,
    farm,
    crop,
    requests,
    notifications,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Compute dynamic crop growth stage from sowing date and Odisha crop calendar
 */
export function computeCropStageFromSowing(sowingDateStr: string, cropId: string) {
  const cal = ODISHA_CROP_CALENDARS[cropId] || ODISHA_CROP_CALENDARS.paddy_kharif;
  const sownMs = new Date(sowingDateStr).getTime();
  const rawDays = isNaN(sownMs) ? 1 : Math.floor((Date.now() - sownMs) / 86400000) + 1;
  const daysSinceSowing = Math.max(1, rawDays);

  const matchedStage =
    cal.stages.find((s) => daysSinceSowing >= s.startDay && daysSinceSowing <= s.endDay) ||
    cal.stages[cal.stages.length - 1];

  return {
    daysSinceSowing,
    stageName: matchedStage.stageName,
    odiaStageName: matchedStage.odiaName,
    waterDemandLevel: matchedStage.waterDemandLevel,
    recommendedDepthMm: matchedStage.recommendedDepthMm,
    advisoryNotes: matchedStage.advisoryNotes,
  };
}
