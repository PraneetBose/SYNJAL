/**
 * Scheme Water-Loss & Pump Energy Monitoring Fetcher
 * Fetches ONLY real rows belonging to the farmer's assigned scheme from existing
 * Supabase tables (water_energy_audits, pumps, pump_telemetry). Never invents telemetry.
 */

import { useState, useEffect, useCallback } from 'react';
import * as FileSystem from 'expo-file-system';
import { supabaseMobile } from './supabase';
import {
  DEFAULT_ADVISOR_NOTIFICATION_PREFS,
  type AdvisorNotificationPreferences,
} from '../shared/irrigation-engine/index.ts';

export interface SchemeAuditTelemetry {
  id: string;
  schemeId: string;
  periodStart: string;
  periodEnd: string;
  waterPumpedLitres: number;
  waterDeliveredLitres: number;
  unaccountedWaterLitres: number;
  energyConsumedKwh: number;
  electricityCostInr: number;
  energyIntensityKwhPer1000L: number;
  lossPercentage: number;
  auditClassification: 'measured' | 'calculated' | 'estimated' | 'simulated' | string;
  isSimulated: boolean;
  recordedAtIso: string;
}

export interface SchemePumpTelemetrySnapshot {
  pumpId: string;
  pumpName: string;
  status: 'running' | 'idle' | 'fault' | 'maintenance' | 'offline';
  ratingKw: number;
  flowRateLps: number;
  measuredPowerKw: number | null;
  cumulativeEnergyKwh: number | null;
  timestamp: string | null;
  isSimulated: boolean;
}

export interface SchemeMonitoringState {
  loading: boolean;
  schemeId: string | null;
  latestAudit: SchemeAuditTelemetry | null;
  pumps: SchemePumpTelemetrySnapshot[];
  lastFetchedAtIso: string | null;
  error: string | null;
  refresh: () => Promise<void>;
}

const PREFS_FILE = FileSystem.documentDirectory + 'synjal_advisor_prefs.json';

export async function loadAdvisorNotificationPrefs(): Promise<AdvisorNotificationPreferences> {
  try {
    const info = await FileSystem.getInfoAsync(PREFS_FILE);
    if (!info.exists) return DEFAULT_ADVISOR_NOTIFICATION_PREFS;
    const raw = await FileSystem.readAsStringAsync(PREFS_FILE);
    const parsed = JSON.parse(raw) as Partial<AdvisorNotificationPreferences>;
    return {
      paused: Boolean(parsed.paused),
      cooldownMinutes:
        typeof parsed.cooldownMinutes === 'number' && parsed.cooldownMinutes >= 5
          ? parsed.cooldownMinutes
          : DEFAULT_ADVISOR_NOTIFICATION_PREFS.cooldownMinutes,
      enabledConditions: {
        ...DEFAULT_ADVISOR_NOTIFICATION_PREFS.enabledConditions,
        ...(parsed.enabledConditions || {}),
      },
    };
  } catch {
    return DEFAULT_ADVISOR_NOTIFICATION_PREFS;
  }
}

export async function saveAdvisorNotificationPrefs(
  prefs: AdvisorNotificationPreferences
): Promise<void> {
  try {
    await FileSystem.writeAsStringAsync(PREFS_FILE, JSON.stringify(prefs));
  } catch {
    // Non-fatal offline preference fallback
  }
}

export async function fetchSchemeMonitoringData(schemeId?: string): Promise<{
  latestAudit: SchemeAuditTelemetry | null;
  pumps: SchemePumpTelemetrySnapshot[];
  error: string | null;
}> {
  if (!schemeId || !schemeId.trim()) {
    return { latestAudit: null, pumps: [], error: null };
  }

  try {
    const { data: auditRows, error: auditErr } = await Promise.race([
      Promise.resolve(
        supabaseMobile
          .from('water_energy_audits')
          .select(
            'id, scheme_id, period_start, period_end, water_pumped_litres, water_delivered_litres, unaccounted_water_litres, energy_consumed_kwh, electricity_cost_inr, energy_intensity_kwh_per_1000l, loss_percentage, audit_classification, created_at'
          )
          .eq('scheme_id', schemeId)
          .order('period_end', { ascending: false })
          .limit(1)
      ),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Audit fetch timeout')), 7000)
      ),
    ]);

    const latestAudit: SchemeAuditTelemetry | null =
      !auditErr && auditRows && auditRows.length > 0
        ? {
            id: String(auditRows[0].id),
            schemeId: String(auditRows[0].scheme_id),
            periodStart: String(auditRows[0].period_start),
            periodEnd: String(auditRows[0].period_end),
            waterPumpedLitres: Number(auditRows[0].water_pumped_litres),
            waterDeliveredLitres: Number(auditRows[0].water_delivered_litres),
            unaccountedWaterLitres: Number(auditRows[0].unaccounted_water_litres),
            energyConsumedKwh: Number(auditRows[0].energy_consumed_kwh),
            electricityCostInr: Number(auditRows[0].electricity_cost_inr),
            energyIntensityKwhPer1000L: Number(auditRows[0].energy_intensity_kwh_per_1000l),
            lossPercentage: Number(auditRows[0].loss_percentage),
            auditClassification: String(auditRows[0].audit_classification || 'estimated'),
            isSimulated: String(auditRows[0].audit_classification || '').toLowerCase() === 'simulated',
            recordedAtIso: String(auditRows[0].created_at || auditRows[0].period_end),
          }
        : null;

    const { data: pumpRows } = await supabaseMobile
      .from('pumps')
      .select('id, scheme_id, name, rating_kw, flow_rate_lps, status')
      .eq('scheme_id', schemeId);

    const pumpsList = Array.isArray(pumpRows) ? pumpRows : [];
    const pumpIds = pumpsList.map((p) => String(p.id));

    const latestTelemetryByPump = new Map<string, any>();
    if (pumpIds.length > 0) {
      const { data: telRows } = await supabaseMobile
        .from('pump_telemetry')
        .select('pump_id, timestamp, status, power_kw, flow_rate_lps, cumulative_energy_kwh, is_simulated')
        .in('pump_id', pumpIds)
        .order('timestamp', { ascending: false })
        .limit(15);

      if (Array.isArray(telRows)) {
        for (const row of telRows) {
          const pid = String(row.pump_id);
          if (!latestTelemetryByPump.has(pid)) {
            latestTelemetryByPump.set(pid, row);
          }
        }
      }
    }

    const pumps: SchemePumpTelemetrySnapshot[] = pumpsList.map((p) => {
      const pid = String(p.id);
      const tel = latestTelemetryByPump.get(pid);
      return {
        pumpId: pid,
        pumpName: String(p.name),
        status: (tel?.status || p.status || 'idle') as SchemePumpTelemetrySnapshot['status'],
        ratingKw: Number(p.rating_kw),
        flowRateLps: Number(tel?.flow_rate_lps ?? p.flow_rate_lps),
        measuredPowerKw:
          tel && typeof tel.power_kw === 'number' && !tel.is_simulated ? Number(tel.power_kw) : null,
        cumulativeEnergyKwh:
          tel && typeof tel.cumulative_energy_kwh === 'number' && !tel.is_simulated
            ? Number(tel.cumulative_energy_kwh)
            : null,
        timestamp: tel?.timestamp ? String(tel.timestamp) : null,
        isSimulated: Boolean(tel?.is_simulated ?? false),
      };
    });

    return { latestAudit, pumps, error: null };
  } catch (err: unknown) {
    return {
      latestAudit: null,
      pumps: [],
      error: err instanceof Error ? err.message : 'Unable to reach scheme meters',
    };
  }
}

export function useSchemeMonitoring(schemeId?: string): SchemeMonitoringState {
  const [loading, setLoading] = useState(Boolean(schemeId));
  const [latestAudit, setLatestAudit] = useState<SchemeAuditTelemetry | null>(null);
  const [pumps, setPumps] = useState<SchemePumpTelemetrySnapshot[]>([]);
  const [lastFetchedAtIso, setLastFetchedAtIso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!schemeId) {
      setLatestAudit(null);
      setPumps([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await fetchSchemeMonitoringData(schemeId);
    setLatestAudit(res.latestAudit);
    setPumps(res.pumps);
    setError(res.error);
    setLastFetchedAtIso(new Date().toISOString());
    setLoading(false);
  }, [schemeId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    loading,
    schemeId: schemeId || null,
    latestAudit,
    pumps,
    lastFetchedAtIso,
    error,
    refresh,
  };
}
