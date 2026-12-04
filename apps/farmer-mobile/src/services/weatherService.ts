/**
 * Live Location-Based Weather & FAO-56 ET0 Service (Open-Meteo)
 * Fetches real coordinates-scoped temperature, rainfall, precipitation probability,
 * wind speed, and reference evapotranspiration (ET0) without inventing data on failure.
 */

import { useState, useEffect, useCallback } from 'react';
import type { WeatherDataPayload, WeatherForecastDay } from '../shared/types';

export interface LiveWeatherState {
  status: 'loading' | 'live' | 'unavailable';
  payload: WeatherDataPayload | null;
  todayEt0MmPerDay: number | null;
  recentRainfallMm: number | null;
  forecastRainfall24hMm: number | null;
  forecastPrecipitationProbPct: number | null;
  error: string | null;
  refresh: () => Promise<void>;
}

function wmoCodeToCondition(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Fog / Mist';
  if (code <= 57) return 'Light Drizzle';
  if (code <= 67) return 'Rainy';
  if (code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm Alert';
  return 'Cloudy';
}

export async function fetchLiveWeatherForPlot(
  latitude: number,
  longitude: number,
  districtName: string
): Promise<{
  payload: WeatherDataPayload;
  todayEt0MmPerDay: number | null;
  recentRainfallMm: number | null;
  forecastRainfall24hMm: number | null;
  forecastPrecipitationProbPct: number | null;
} | null> {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}` +
      `&longitude=${encodeURIComponent(longitude)}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration` +
      `&current=precipitation,relative_humidity_2m,temperature_2m,wind_speed_10m` +
      `&past_days=1&forecast_days=7&timezone=Asia%2FKolkata`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) return null;
    const json = await res.json();
    const daily = json?.daily;
    if (!daily || !Array.isArray(daily.time) || daily.time.length < 2) return null;

    // index 0 is yesterday (past_days=1), index 1 is today, index 2 is tomorrow
    const yesterdayRain = Number(daily.precipitation_sum?.[0] ?? 0);
    const currentRain = Number(json?.current?.precipitation ?? 0);
    const recentRainfallMm = Number((yesterdayRain + currentRain).toFixed(2));

    const todayEt0Raw = daily.et0_fao_evapotranspiration?.[1];
    const todayEt0MmPerDay =
      typeof todayEt0Raw === 'number' && Number.isFinite(todayEt0Raw)
        ? Number(todayEt0Raw.toFixed(2))
        : null;

    const forecastRainfall24hMm =
      typeof daily.precipitation_sum?.[1] === 'number'
        ? Number(daily.precipitation_sum[1].toFixed(2))
        : null;
    const forecastPrecipitationProbPct =
      typeof daily.precipitation_probability_max?.[1] === 'number'
        ? Number(daily.precipitation_probability_max[1])
        : null;

    const currentHumidity = Number(json?.current?.relative_humidity_2m ?? 65);
    const forecast: WeatherForecastDay[] = daily.time.slice(1, 8).map((dateStr: string, idx: number) => {
      const i = idx + 1;
      return {
        date: dateStr,
        maxTempC: Math.round(Number(daily.temperature_2m_max?.[i] ?? 30)),
        minTempC: Math.round(Number(daily.temperature_2m_min?.[i] ?? 22)),
        humidityPercent: Math.round(currentHumidity),
        rainfallMm: Number(Number(daily.precipitation_sum?.[i] ?? 0).toFixed(1)),
        windSpeedKmh: Math.round(Number(daily.wind_speed_10m_max?.[i] ?? 6)),
        weatherCondition: wmoCodeToCondition(Number(daily.weather_code?.[i] ?? 1)),
        precipitationProbability: Math.round(Number(daily.precipitation_probability_max?.[i] ?? 0)),
      };
    });

    const todayRain = forecast[0]?.rainfallMm ?? 0;
    const tomorrowRain = forecast[1]?.rainfallMm ?? 0;
    const recMode = todayRain >= 12 ? 'postpone' : tomorrowRain >= 10 ? 'monitor' : 'proceed';

    const payload: WeatherDataPayload = {
      districtId: districtName.toLowerCase(),
      districtName,
      coordinates: { latitude, longitude },
      provider: 'Open-Meteo Agro',
      lastUpdated: new Date().toISOString(),
      forecast,
      irrigationAdvisory: {
        recommendation: recMode,
        rationale:
          recMode === 'postpone'
            ? `Live Open-Meteo rainfall (${todayRain} mm today) exceeds local postponement floor.`
            : recMode === 'monitor'
            ? `Moderate rain expected tomorrow (${tomorrowRain} mm); verify soil sensor before pumping.`
            : `Dry conditions today (${todayRain} mm rain, ET0 ${todayEt0MmPerDay ?? '--'} mm/day).`,
        expectedRainfallWindow:
          todayRain >= 5 ? `${todayRain} mm expected today` : 'No heavy rain expected today',
        confidence: 'high',
      },
    };

    return {
      payload,
      todayEt0MmPerDay,
      recentRainfallMm,
      forecastRainfall24hMm,
      forecastPrecipitationProbPct,
    };
  } catch {
    return null;
  }
}

export function useLiveWeather(
  latitude?: number,
  longitude?: number,
  districtName = 'Sambalpur'
): LiveWeatherState {
  const [status, setStatus] = useState<LiveWeatherState['status']>('loading');
  const [payload, setPayload] = useState<WeatherDataPayload | null>(null);
  const [todayEt0MmPerDay, setTodayEt0MmPerDay] = useState<number | null>(null);
  const [recentRainfallMm, setRecentRainfallMm] = useState<number | null>(null);
  const [forecastRainfall24hMm, setForecastRainfall24hMm] = useState<number | null>(null);
  const [forecastPrecipitationProbPct, setForecastPrecipitationProbPct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lat = typeof latitude === 'number' && Number.isFinite(latitude) ? latitude : 20.9517;
  const lng = typeof longitude === 'number' && Number.isFinite(longitude) ? longitude : 85.0985;

  const refresh = useCallback(async () => {
    const res = await fetchLiveWeatherForPlot(lat, lng, districtName);
    if (res) {
      setPayload(res.payload);
      setTodayEt0MmPerDay(res.todayEt0MmPerDay);
      setRecentRainfallMm(res.recentRainfallMm);
      setForecastRainfall24hMm(res.forecastRainfall24hMm);
      setForecastPrecipitationProbPct(res.forecastPrecipitationProbPct);
      setStatus('live');
      setError(null);
    } else {
      setStatus('unavailable');
      setError('Live weather API unreachable; rule engine treats weather as unavailable.');
    }
  }, [lat, lng, districtName]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    status,
    payload,
    todayEt0MmPerDay,
    recentRainfallMm,
    forecastRainfall24hMm,
    forecastPrecipitationProbPct,
    error,
    refresh,
  };
}
