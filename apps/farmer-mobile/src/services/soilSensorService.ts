/**
 * Live Field Soil Moisture Sensor Service (ESP32 + YL-69/LM393 -> Supabase)
 * Polls public.soil_sensor_readings for the logged-in farmer or paired ESP32 device.
 */

import { useState, useEffect, useCallback } from 'react';
import * as FileSystem from 'expo-file-system';
import { supabaseMobile } from './supabase';

export interface SoilSensorReading {
  id: string;
  deviceId: string;
  farmerId?: string;
  rawAdc: number;
  moisturePercent: number;
  isDryAlert: boolean;
  recordedAt: string;
}

export const DEFAULT_SOIL_DEVICE_ID = 'ESP32-SOIL-01';
const DEVICE_CONFIG_FILE = FileSystem.documentDirectory + 'synjal_soil_device.json';

export async function loadPairedSoilDeviceId(): Promise<string> {
  try {
    const info = await FileSystem.getInfoAsync(DEVICE_CONFIG_FILE);
    if (!info.exists) return DEFAULT_SOIL_DEVICE_ID;
    const raw = await FileSystem.readAsStringAsync(DEVICE_CONFIG_FILE);
    const parsed = JSON.parse(raw) as { deviceId?: string };
    return parsed.deviceId?.trim() || DEFAULT_SOIL_DEVICE_ID;
  } catch {
    return DEFAULT_SOIL_DEVICE_ID;
  }
}

export async function savePairedSoilDeviceId(deviceId: string): Promise<string> {
  const clean = deviceId.trim() || DEFAULT_SOIL_DEVICE_ID;
  try {
    await FileSystem.writeAsStringAsync(
      DEVICE_CONFIG_FILE,
      JSON.stringify({ deviceId: clean })
    );
  } catch {
    // Non-fatal fallback
  }
  return clean;
}

export async function fetchLatestSoilReading(
  farmerId?: string,
  deviceId: string = DEFAULT_SOIL_DEVICE_ID
): Promise<SoilSensorReading | null> {
  try {
    const cleanDevice = deviceId.trim() || DEFAULT_SOIL_DEVICE_ID;
    const cleanFarmer = farmerId?.trim();

    let query = supabaseMobile
      .from('soil_sensor_readings')
      .select('id, device_id, farmer_id, raw_adc, moisture_percent, is_dry_alert, recorded_at')
      .order('recorded_at', { ascending: false })
      .limit(1);

    if (cleanFarmer) {
      query = query.or(`farmer_id.eq.${cleanFarmer},device_id.eq.${cleanDevice}`);
    } else {
      query = query.eq('device_id', cleanDevice);
    }

    const { data, error } = await Promise.race([
      Promise.resolve(query),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Soil sensor fetch timed out')), 7000)
      ),
    ]);

    if (error || !data || data.length === 0) {
      return null;
    }

    const row = data[0];
    return {
      id: String(row.id),
      deviceId: String(row.device_id || cleanDevice),
      farmerId: row.farmer_id || undefined,
      rawAdc: Number(row.raw_adc),
      moisturePercent: Number(row.moisture_percent),
      isDryAlert: Boolean(row.is_dry_alert),
      recordedAt: String(row.recorded_at),
    };
  } catch {
    return null;
  }
}

export function formatSensorAge(isoTime?: string, isOdia = false): string {
  if (!isoTime) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoTime).getTime()) / 1000));
  if (diffSec < 60) return isOdia ? `${diffSec} ସେକେଣ୍ଡ ପୂର୍ବେ` : `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return isOdia ? `${diffMin} ମିନିଟ୍ ପୂର୍ବେ` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return isOdia ? `${diffHr} ଘଣ୍ଟା ପୂର୍ବେ` : `${diffHr}h ago`;
}

export function useLiveSoilMoisture(farmerId?: string) {
  const [pairedDeviceId, setPairedDeviceIdState] = useState<string>(DEFAULT_SOIL_DEVICE_ID);
  const [reading, setReading] = useState<SoilSensorReading | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refresh = useCallback(
    async (overrideDevice?: string) => {
      const targetDevice = overrideDevice || pairedDeviceId;
      const latest = await fetchLatestSoilReading(farmerId, targetDevice);
      if (latest) {
        setReading(latest);
      }
      setLoading(false);
    },
    [farmerId, pairedDeviceId]
  );

  useEffect(() => {
    let active = true;
    loadPairedSoilDeviceId().then((id) => {
      if (!active) return;
      setPairedDeviceIdState(id);
      void fetchLatestSoilReading(farmerId, id).then((res) => {
        if (!active) return;
        if (res) setReading(res);
        setLoading(false);
      });
    });
    return () => {
      active = false;
    };
  }, [farmerId]);

  useEffect(() => {
    const timer = setInterval(() => {
      void refresh();
    }, 8000);
    return () => clearInterval(timer);
  }, [refresh]);

  const updatePairedDevice = useCallback(
    async (nextDeviceId: string) => {
      const saved = await savePairedSoilDeviceId(nextDeviceId);
      setPairedDeviceIdState(saved);
      setReading(null);
      setLoading(true);
      await refresh(saved);
    },
    [refresh]
  );

  const isRecent = reading
    ? Date.now() - new Date(reading.recordedAt).getTime() <= 5 * 60 * 1000
    : false;

  return {
    reading,
    isLive: isRecent,
    loading,
    pairedDeviceId,
    updatePairedDevice,
    refresh,
  };
}
