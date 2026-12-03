import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import type {
  FarmerProfile,
  Farm,
  FarmCropRecord,
  IrrigationRequest,
  WeatherDataPayload,
  SatelliteObservation,
  NotificationItem,
} from '../shared/types';
import {
  INITIAL_WEATHER,
  INITIAL_SATELLITE_OBSERVATIONS,
} from '../shared/data/seedData';
import { ODISHA_CROP_CALENDARS, ODISHA_LIFT_SCHEMES } from '../shared/constants/odisha';
import { TRANSLATIONS, SupportedLanguage } from '../theme/i18n';
import { generateUniqueFarmerId } from './emailAuthService';
import {
  MobileFarmerSession,
  PersistedFarmerAccount,
  saveActiveSessionFile,
  loadActiveSessionFile,
  saveAccountEverywhere,
  findRegisteredAccount,
  computeCropStageFromSowing,
  pushSingleRequestToSupabase,
  fetchLatestRequestsAndNotifications,
} from './farmerDbService';

export type { MobileFarmerSession };

interface FarmerContextType {
  session: MobileFarmerSession | null;
  farmerProfile: FarmerProfile | null;
  farm: Farm | null;
  crop: FarmCropRecord | null;
  requests: IrrigationRequest[];
  weather: WeatherDataPayload;
  satellite: SatelliteObservation;
  satelliteObs: SatelliteObservation;
  notifications: NotificationItem[];
  language: SupportedLanguage;
  t: typeof TRANSLATIONS['en'];
  isOnline: boolean;
  setLanguage: (lang: SupportedLanguage) => void;
  registerFarmer: (data: {
    fullName: string;
    mobileNumber: string;
    email: string;
    address: string;
    district: string;
    block: string;
    gramPanchayat: string;
    village: string;
    schemeId: string;
    schemeName: string;
    farmAreaAcres: number;
    plotsCount: number;
    cropId?: string;
    cropName: string;
    sowingDate: string;
    latitude?: number;
    longitude?: number;
  }) => Promise<MobileFarmerSession>;
  lookupAccountForLogin: (identifier: string) => Promise<PersistedFarmerAccount | null>;
  loginWithIdentifier: (identifier: string) => Promise<{ success: boolean; reason?: string }>;
  logout: () => Promise<void>;
  submitIrrigationRequest: (
    requestedHours: number,
    urgency: 'routine' | 'urgent' | 'critical',
    notes: string
  ) => Promise<{ request: IrrigationRequest | null; cloudSynced: boolean; error?: string }>;
  submitSupportTicket: (input: {
    issueType: string;
    urgency: 'routine' | 'urgent' | 'critical';
    subject: string;
    details: string;
  }) => Promise<{ request: IrrigationRequest | null; cloudSynced: boolean; error?: string }>;
  refreshRequestsFromCloud: () => Promise<boolean>;
  updateFarmCoordinates: (latitude: number, longitude: number, detectedVillage?: string) => void;
  markNotificationRead: (notifId: string) => void;
  isLoading: boolean;
}

const FarmerContext = createContext<FarmerContextType | undefined>(undefined);

export const FarmerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // ZERO HARDCODED PRE-LOGIN DATA: Always start null until restored or logged in
  const [session, setSession] = useState<MobileFarmerSession | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [farm, setFarm] = useState<Farm | null>(null);
  const [crop, setCrop] = useState<FarmCropRecord | null>(null);
  const [requests, setRequests] = useState<IrrigationRequest[]>([]);
  const [weather] = useState<WeatherDataPayload>(INITIAL_WEATHER);
  const [satellite] = useState<SatelliteObservation>(INITIAL_SATELLITE_OBSERVATIONS[0]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [language, setLanguageState] = useState<SupportedLanguage>('en');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOnline] = useState<boolean>(true);

  const latestStateRef = useRef({
    session,
    farmerProfile,
    farm,
    crop,
    requests,
    notifications,
  });
  latestStateRef.current = {
    session,
    farmerProfile,
    farm,
    crop,
    requests,
    notifications,
  };

  const applyAccountToState = (account: PersistedFarmerAccount) => {
    // Recompute current crop stage dynamically against today's clock
    const stageInfo = computeCropStageFromSowing(account.crop.sowingDate, account.crop.cropId);
    const dynamicCrop: FarmCropRecord = {
      ...account.crop,
      currentStageName: stageInfo.stageName,
      currentStageDay: stageInfo.daysSinceSowing,
      waterDemandLevel: stageInfo.waterDemandLevel,
      recommendedDepthMm: stageInfo.recommendedDepthMm,
    };

    setSession(account.session);
    setFarmerProfile(account.farmerProfile);
    setFarm(account.farm);
    setCrop(dynamicCrop);
    setRequests(account.requests || []);
    setNotifications(account.notifications || []);
    setLanguageState(account.session.language || 'en');
  };

  // Keep user logged in across app restarts until explicit logout
  useEffect(() => {
    async function restoreLoggedInSession() {
      try {
        const activeAccount = await loadActiveSessionFile();
        if (activeAccount && activeAccount.session?.farmerId) {
          applyAccountToState(activeAccount);

          // Background refresh from registry / Supabase cloud if available
          const fresh = await findRegisteredAccount(
            activeAccount.session.email || activeAccount.session.farmerId
          );
          if (fresh) {
            applyAccountToState(fresh);
            await saveActiveSessionFile(fresh);
          }
        }
      } catch (err) {
        console.warn('Could not restore persisted session:', err);
      } finally {
        setIsLoading(false);
      }
    }
    restoreLoggedInSession();
  }, []);

  /**
   * Persist current full snapshot into local DB, active session, and Supabase cloud
   */
  const syncCurrentState = async (overrides: Partial<PersistedFarmerAccount>) => {
    const nextSession = overrides.session ?? session;
    const nextProfile = overrides.farmerProfile ?? farmerProfile;
    const nextFarm = overrides.farm ?? farm;
    const nextCrop = overrides.crop ?? crop;
    const nextRequests = overrides.requests ?? requests;
    const nextNotifications = overrides.notifications ?? notifications;

    if (!nextSession || !nextProfile || !nextFarm || !nextCrop) return;

    const fullAccount: PersistedFarmerAccount = {
      session: nextSession,
      farmerProfile: nextProfile,
      farm: nextFarm,
      crop: nextCrop,
      requests: nextRequests,
      notifications: nextNotifications,
      updatedAt: new Date().toISOString(),
    };

    await saveActiveSessionFile(fullAccount);
    await saveAccountEverywhere(fullAccount);
  };

  /**
   * Complete Registration, generate Farmer ID, and persist to DB + Cloud
   */
  const registerFarmer = async (data: {
    fullName: string;
    mobileNumber: string;
    email: string;
    address: string;
    district: string;
    block: string;
    gramPanchayat: string;
    village: string;
    schemeId: string;
    schemeName: string;
    farmAreaAcres: number;
    plotsCount: number;
    cropId?: string;
    cropName: string;
    sowingDate: string;
    latitude?: number;
    longitude?: number;
  }): Promise<MobileFarmerSession> => {
    const normalizedEmail = data.email.trim().toLowerCase();

    // Reuse existing Farmer ID if re-registering same email, otherwise generate a fresh unique ID
    const existing = await findRegisteredAccount(normalizedEmail);
    const newFarmerId = existing?.session.farmerId || generateUniqueFarmerId();
    const nowIso = new Date().toISOString();

    const newSession: MobileFarmerSession = {
      farmerId: newFarmerId,
      fullName: data.fullName.trim(),
      mobileNumber: data.mobileNumber.trim(),
      email: normalizedEmail,
      address: data.address.trim() || `${data.village.trim()}, ${data.block.trim()}`,
      district: data.district.trim(),
      block: data.block.trim(),
      gramPanchayat: data.gramPanchayat.trim(),
      village: data.village.trim(),
      associatedSchemeId: data.schemeId,
      schemeName: data.schemeName,
      language,
      onboardingCompleted: true,
    };

    const profile: FarmerProfile = {
      id: `f_${newFarmerId}`,
      farmerId: newFarmerId,
      userId: `u_${newFarmerId}`,
      fullName: newSession.fullName,
      mobile: newSession.mobileNumber,
      email: newSession.email,
      address: newSession.address,
      districtId: newSession.district.toLowerCase(),
      districtName: newSession.district,
      blockId: newSession.block.toLowerCase(),
      blockName: newSession.block,
      gramPanchayat: newSession.gramPanchayat,
      village: newSession.village,
      verificationStatus: 'verified',
      associatedSchemeId: data.schemeId,
      createdAt: existing?.farmerProfile.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const lat = data.latitude ?? 20.9517;
    const lng = data.longitude ?? 85.0985;
    const totalPlots = Math.max(1, data.plotsCount || 1);

    const newFarm: Farm = {
      id: `farm_${newFarmerId.toLowerCase()}`,
      farmerId: newFarmerId,
      name: `${newSession.fullName.split(' ')[0]}'s Farm`,
      totalAreaAcres: data.farmAreaAcres,
      schemeId: data.schemeId,
      schemeName: data.schemeName,
      village: newSession.village,
      coordinates: { latitude: lat, longitude: lng },
      plots: Array.from({ length: totalPlots }).map((_, i) => ({
        id: `plot_${i + 1}_${newFarmerId}`,
        plotNumber: `Plot ${i + 1}`,
        areaAcres: Number((data.farmAreaAcres / totalPlots).toFixed(2)),
        soilType: 'Alluvial Loam',
        coordinates: { latitude: lat, longitude: lng },
      })),
      createdAt: existing?.farm.createdAt || nowIso,
    };

    // Resolve exact selected Odisha crop calendar definition
    const matchedCal =
      (data.cropId && ODISHA_CROP_CALENDARS[data.cropId]) ||
      Object.values(ODISHA_CROP_CALENDARS).find(
        (c) => c.cropName.toLowerCase() === data.cropName.toLowerCase()
      ) ||
      ODISHA_CROP_CALENDARS.paddy_kharif;

    const cleanSowingDate = data.sowingDate.trim() || nowIso.slice(0, 10);
    const stageInfo = computeCropStageFromSowing(cleanSowingDate, matchedCal.cropId);
    const harvestDate = new Date(
      (new Date(cleanSowingDate).getTime() || Date.now()) + matchedCal.durationDays * 86400000
    )
      .toISOString()
      .slice(0, 10);

    const newCrop: FarmCropRecord = {
      id: `crop_${newFarmerId.toLowerCase()}`,
      farmerId: newFarmerId,
      farmId: newFarm.id,
      plotId: newFarm.plots[0].id,
      cropId: matchedCal.cropId,
      cropName: matchedCal.cropName,
      season: matchedCal.season,
      sowingDate: cleanSowingDate,
      estimatedHarvestDate: harvestDate,
      currentStageName: stageInfo.stageName,
      currentStageDay: stageInfo.daysSinceSowing,
      waterDemandLevel: stageInfo.waterDemandLevel,
      recommendedDepthMm: stageInfo.recommendedDepthMm,
      active: true,
    };

    const welcomeNotif: NotificationItem = {
      id: `notif_welcome_${Date.now()}`,
      recipientUserId: newFarmerId,
      recipientRole: 'farmer',
      title: 'SYNJAL Registration Complete',
      odiaTitle: 'SYNJAL ପଞ୍ଜୀକରଣ ସଫଳ ହେଲା',
      message: `Welcome ${newSession.fullName}! Your Farmer ID is ${newFarmerId}, linked to ${data.schemeName}.`,
      odiaMessage: `ସ୍ୱାଗତ ${newSession.fullName}! ଆପଣଙ୍କ କୃଷକ ID ହେଉଛି ${newFarmerId}।`,
      type: 'success',
      createdAt: nowIso,
      read: false,
    };

    const account: PersistedFarmerAccount = {
      session: newSession,
      farmerProfile: profile,
      farm: newFarm,
      crop: newCrop,
      requests: existing?.requests || [],
      notifications: [welcomeNotif, ...(existing?.notifications || [])],
      updatedAt: nowIso,
    };

    applyAccountToState(account);
    await saveActiveSessionFile(account);
    await saveAccountEverywhere(account);

    return newSession;
  };

  /**
   * Lookup registered account before sending login OTP (returns null if unregistered)
   */
  const lookupAccountForLogin = async (identifier: string): Promise<PersistedFarmerAccount | null> => {
    return findRegisteredAccount(identifier);
  };

  /**
   * Authenticate with Email or Farmer ID and restore their exact saved account
   */
  const loginWithIdentifier = async (
    identifier: string
  ): Promise<{ success: boolean; reason?: string }> => {
    const account = await findRegisteredAccount(identifier);

    if (!account) {
      return {
        success: false,
        reason: 'Account not found. Please register for a SYNJAL Farmer ID first.',
      };
    }

    applyAccountToState(account);
    await saveActiveSessionFile(account);
    return { success: true };
  };

  /**
   * Sign Out: clears active session pointer ONLY. Saved user database remains intact!
   */
  const logout = async () => {
    setSession(null);
    setFarmerProfile(null);
    setFarm(null);
    setCrop(null);
    setRequests([]);
    setNotifications([]);
    await saveActiveSessionFile(null);
  };

  /**
   * Switch Language (Strict Single Mode: 'en' OR 'or') & save to user account
   */
  const setLanguage = (newLang: SupportedLanguage) => {
    setLanguageState(newLang);
    if (session) {
      const updatedSession = { ...session, language: newLang };
      setSession(updatedSession);
      syncCurrentState({ session: updatedSession });
    }
  };

  /**
   * Save live GPS coordinates to the farmer's persisted farm record
   */
  const updateFarmCoordinates = (
    latitude: number,
    longitude: number,
    detectedVillage?: string
  ) => {
    if (!farm || !session) return;
    const updatedFarm: Farm = {
      ...farm,
      coordinates: { latitude, longitude },
      plots: farm.plots.map((p) => ({
        ...p,
        coordinates: { latitude, longitude },
      })),
    };
    setFarm(updatedFarm);
    syncCurrentState({ farm: updatedFarm });
  };

  /**
   * Shared helper to persist & push any Water Request or Electricity/Support Ticket
   */
  const persistAndPushTicket = async (
    newReq: IrrigationRequest,
    notif: NotificationItem
  ): Promise<{ cloudSynced: boolean; error?: string }> => {
    const snap = latestStateRef.current;
    const nextRequests = [newReq, ...snap.requests];
    const nextNotifications = [notif, ...snap.notifications];

    setRequests((prev) => [newReq, ...prev.filter((r) => r.id !== newReq.id)]);
    setNotifications((prev) => [notif, ...prev.filter((n) => n.id !== notif.id)]);

    if (!snap.session || !snap.farmerProfile || !snap.farm || !snap.crop) {
      return { cloudSynced: false, error: 'Active session incomplete' };
    }

    const fullAccount: PersistedFarmerAccount = {
      session: snap.session,
      farmerProfile: snap.farmerProfile,
      farm: snap.farm,
      crop: snap.crop,
      requests: nextRequests,
      notifications: nextNotifications,
      updatedAt: new Date().toISOString(),
    };

    try {
      await saveActiveSessionFile(fullAccount);
      const res = await pushSingleRequestToSupabase(snap.session, newReq, notif, fullAccount);
      // Update persistent local registry in background without blocking submit button
      void saveAccountEverywhere(fullAccount);
      return { cloudSynced: res.ok, error: res.error };
    } catch (err: any) {
      return { cloudSynced: false, error: err?.message || 'Failed to sync' };
    }
  };

  /**
   * Submit Real Irrigation Request & persist to DB + Cloud
   */
  const submitIrrigationRequest = async (
    requestedHours: number,
    urgency: 'routine' | 'urgent' | 'critical',
    notes: string
  ): Promise<{ request: IrrigationRequest | null; cloudSynced: boolean; error?: string }> => {
    const snap = latestStateRef.current;
    if (!snap.session || !snap.farm || !snap.crop) {
      return { request: null, cloudSynced: false, error: 'Please complete login first.' };
    }

    const nowIso = new Date().toISOString();
    const matchedScheme = ODISHA_LIFT_SCHEMES.find(
      (s) => s.id === snap.session!.associatedSchemeId
    );
    const flowLps = matchedScheme?.dischargeCapacityLps
      ? Math.round(matchedScheme.dischargeCapacityLps / Math.max(1, matchedScheme.totalPumps))
      : 138;

    const newReq: IrrigationRequest = {
      id: `req_${snap.session.farmerId.slice(-4).toLowerCase()}_${Date.now().toString().slice(-5)}`,
      farmerId: snap.session.farmerId,
      farmerName: snap.session.fullName,
      farmId: snap.farm.id,
      plotId: snap.farm.plots[0]?.id || 'plot_1',
      schemeId: snap.session.associatedSchemeId,
      requestCategory: 'water',
      escalationLevel: 0,
      cropName: snap.crop.cropName,
      cropStage: `${snap.crop.currentStageName} (Day ${snap.crop.currentStageDay})`,
      requestedHours,
      estimatedVolumeLitres: Math.round(requestedHours * flowLps * 3600),
      urgency,
      status: 'submitted',
      submittedAt: nowIso,
      notes,
    };

    const notif: NotificationItem = {
      id: `notif_${Date.now()}`,
      recipientUserId: snap.session.farmerId,
      recipientRole: 'farmer',
      title: 'Irrigation Request Submitted',
      odiaTitle: 'ଜଳସେଚନ ଆବେଦନ ଦାଖଲ ହେଲା',
      message: `Request #${newReq.id.toUpperCase()} for ${requestedHours} hrs (${newReq.estimatedVolumeLitres.toLocaleString('en-IN')} L) queued for ${snap.session.schemeName}.`,
      odiaMessage: `${requestedHours} ଘଣ୍ଟା ପାଇଁ ଆବେଦନ ସଫଳତାର ସହ ଦାଖଲ ହେଲା।`,
      type: 'info',
      createdAt: nowIso,
      read: false,
    };

    const { cloudSynced, error } = await persistAndPushTicket(newReq, notif);
    return { request: newReq, cloudSynced, error };
  };

  /**
   * Raise a Support / Electricity Appeal Ticket synced to the Admin & Govt Portal
   */
  const submitSupportTicket = async (input: {
    issueType: string;
    urgency: 'routine' | 'urgent' | 'critical';
    subject: string;
    details: string;
  }): Promise<{ request: IrrigationRequest | null; cloudSynced: boolean; error?: string }> => {
    const snap = latestStateRef.current;
    if (!snap.session || !snap.farm || !snap.crop) {
      return { request: null, cloudSynced: false, error: 'Please complete login first.' };
    }

    const nowIso = new Date().toISOString();
    const ticketId = `tkt_${snap.session.farmerId.slice(-4).toLowerCase()}_${Date.now().toString().slice(-5)}`;
    const cleanSubject = input.subject.trim() || input.issueType;
    const cleanDetails = input.details.trim();
    const formattedAppeal = `[${input.issueType}] ${cleanSubject}${cleanDetails ? ` — ${cleanDetails}` : ''}`;

    const newTicket: IrrigationRequest = {
      id: ticketId,
      farmerId: snap.session.farmerId,
      farmerName: snap.session.fullName,
      farmId: snap.farm.id,
      plotId: snap.farm.plots[0]?.id || 'plot_1',
      schemeId: snap.session.associatedSchemeId,
      requestCategory: 'electricity',
      appealDetails: formattedAppeal,
      escalationLevel: 0,
      cropName: cleanSubject,
      cropStage: input.issueType,
      requestedHours: 1, // Satisfies DB CHECK (requested_hours > 0) while flagged as electricity/ticket
      estimatedVolumeLitres: 0,
      urgency: input.urgency,
      status: 'submitted',
      submittedAt: nowIso,
      notes: formattedAppeal,
    };

    const notif: NotificationItem = {
      id: `notif_${Date.now()}`,
      recipientUserId: snap.session.farmerId,
      recipientRole: 'farmer',
      title: 'Support Ticket Raised',
      odiaTitle: 'ସହାୟତା ଟିକେଟ୍ ଦାଖଲ ହେଲା',
      message: `Ticket #${ticketId.toUpperCase()} (${input.issueType}) sent to ${snap.session.schemeName} authorities.`,
      odiaMessage: `ଟିକେଟ୍ #${ticketId.toUpperCase()} ଅଧିକାରୀଙ୍କ ନିକଟକୁ ପଠାଯାଇଛି।`,
      type: 'info',
      createdAt: nowIso,
      read: false,
    };

    const { cloudSynced, error } = await persistAndPushTicket(newTicket, notif);
    return { request: newTicket, cloudSynced, error };
  };

  /**
   * Pull live portal decisions, rejection reasons, escalations & alerts from Supabase.
   * Memoized with [] + latestStateRef so callers in useEffect never trigger render loops.
   */
  const refreshRequestsFromCloud = useCallback(async (): Promise<boolean> => {
    const snap = latestStateRef.current;
    if (!snap.session || !snap.farm || !snap.crop || !snap.farmerProfile) return false;

    const { requests: cloudReqs, notifications: cloudNotifs } =
      await fetchLatestRequestsAndNotifications(
        snap.session.farmerId,
        snap.farm.id,
        snap.farm.plots[0]?.id || 'plot_1',
        snap.session.associatedSchemeId
      );

    if (!cloudReqs && !cloudNotifs) return false;

    const after = latestStateRef.current;
    let mergedReqs = after.requests;
    if (cloudReqs) {
      const cloudIds = new Set(cloudReqs.map((r) => r.id));
      const localPending = after.requests.filter((r) => !cloudIds.has(r.id));
      mergedReqs = [...localPending, ...cloudReqs];
      setRequests(mergedReqs);
    }

    let mergedNotifs = after.notifications;
    if (cloudNotifs) {
      const cloudNotifIds = new Set(cloudNotifs.map((n) => n.id));
      const localOnly = after.notifications.filter((n) => !cloudNotifIds.has(n.id));
      mergedNotifs = [...localOnly, ...cloudNotifs];
      setNotifications(mergedNotifs);
    }

    if (after.session && after.farmerProfile && after.farm && after.crop) {
      await saveActiveSessionFile({
        session: after.session,
        farmerProfile: after.farmerProfile,
        farm: after.farm,
        crop: after.crop,
        requests: mergedReqs,
        notifications: mergedNotifs,
        updatedAt: new Date().toISOString(),
      });
    }
    return true;
  }, []);

  const markNotificationRead = (notifId: string) => {
    const nextNotifications = notifications.map((n) =>
      n.id === notifId ? { ...n, read: true } : n
    );
    setNotifications(nextNotifications);
    syncCurrentState({ notifications: nextNotifications });
  };

  const currentTranslations = TRANSLATIONS[language] || TRANSLATIONS.en;

  return (
    <FarmerContext.Provider
      value={{
        session,
        farmerProfile,
        farm,
        crop,
        requests,
        weather,
        satellite,
        satelliteObs: satellite,
        notifications,
        language,
        t: currentTranslations,
        isOnline,
        setLanguage,
        registerFarmer,
        lookupAccountForLogin,
        loginWithIdentifier,
        logout,
        submitIrrigationRequest,
        submitSupportTicket,
        refreshRequestsFromCloud,
        updateFarmCoordinates,
        markNotificationRead,
        isLoading,
      }}
    >
      {children}
    </FarmerContext.Provider>
  );
};

export const useFarmerData = () => {
  const context = useContext(FarmerContext);
  if (!context) {
    throw new Error('useFarmerData must be used within a FarmerProvider');
  }
  return context;
};
