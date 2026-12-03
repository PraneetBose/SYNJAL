import { useState, useEffect } from 'react';

export interface EnergyTickPoint {
  ratePerUnit: number; // ₹ per kWh (unit)
  unitsConsumed: number; // kWh today
  estimatedBillInr: number; // ₹ running bill today
  deltaRate: number; // change vs previous tick
  deltaPercent: number;
  highRate: number;
  lowRate: number;
  history: number[]; // recent prices for stock-style sparkline
  isHighTariff: boolean;
  timestamp: string;
}

/**
 * Simulated Live Electric Unit & TOD Bill Ticker (Prototype Telemetry Stream)
 * Fluctuates smoothly like a live market ticker to visualize TOD unit rate highs & lows.
 */
export function useLiveEnergyTicker(): EnergyTickPoint {
  const [tick, setTick] = useState<EnergyTickPoint>(() => {
    const initialHistory = [4.85, 5.1, 4.92, 4.65, 4.35, 3.9, 3.6, 3.85, 4.15, 4.45, 4.2, 4.32];
    const startRate = initialHistory[initialHistory.length - 1];
    const units = 48.6;
    return {
      ratePerUnit: startRate,
      unitsConsumed: units,
      estimatedBillInr: Number((units * startRate).toFixed(2)),
      deltaRate: -0.12,
      deltaPercent: -2.7,
      highRate: 7.45,
      lowRate: 3.18,
      history: initialHistory,
      isHighTariff: startRate >= 5.5,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setTick((prev) => {
        // Mean-reverting random walk between ₹3.15 (off-peak) and ₹7.65 (peak)
        const step = (Math.random() - 0.48) * 0.46;
        let nextRate = Number((prev.ratePerUnit + step).toFixed(2));
        if (nextRate < 3.15) nextRate = 3.22;
        if (nextRate > 7.65) nextRate = 7.52;

        const deltaRate = Number((nextRate - prev.ratePerUnit).toFixed(2));
        const deltaPercent = Number(((deltaRate / prev.ratePerUnit) * 100).toFixed(2));
        const nextUnits = Number((prev.unitsConsumed + Math.random() * 0.14).toFixed(2));
        const nextBill = Number((nextUnits * nextRate).toFixed(2));
        const nextHistory = [...prev.history.slice(1), nextRate];

        return {
          ratePerUnit: nextRate,
          unitsConsumed: nextUnits,
          estimatedBillInr: nextBill,
          deltaRate,
          deltaPercent,
          highRate: Math.max(prev.highRate, nextRate),
          lowRate: Math.min(prev.lowRate, nextRate),
          history: nextHistory,
          isHighTariff: nextRate >= 5.5,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
      });
    }, 2200);

    return () => clearInterval(interval);
  }, []);

  return tick;
}

export function buildSparklinePath(
  values: number[],
  width: number,
  height: number,
  padding = 4
): string {
  if (!values || values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.25, max - min);
  const usableW = width - padding * 2;
  const usableH = height - padding * 2;

  return values
    .map((val, idx) => {
      const x = padding + (idx / (values.length - 1)) * usableW;
      const norm = (val - min) / span;
      const y = height - padding - norm * usableH;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}
