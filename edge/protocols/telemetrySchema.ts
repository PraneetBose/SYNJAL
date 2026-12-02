/**
 * JalSetu Edge IoT Telemetry & Protocol Specifications
 * Standard payload structures for ESP32 nodes, LoRa gateways, and MQTT brokers
 */

export interface EdgeSensorPacket {
  nodeId: string;           // e.g. "ESP32-HRK-GW-01"
  schemeId: string;         // e.g. "scheme_hirakud_01"
  pumpId: string;           // e.g. "pmp_hrk_01"
  sequenceNumber: number;
  timestamp: string;        // ISO-8601 UTC timestamp

  // Layer 1 Physical & Electrical Measurements
  electrical: {
    voltagePhaseA: number;  // Volts RMS (Nominal: 415V L-L)
    voltagePhaseB: number;
    voltagePhaseC: number;
    currentPhaseA: number;  // Amperes RMS
    currentPhaseB: number;
    currentPhaseC: number;
    activePowerKw: number;
    powerFactor: number;
    frequencyHz: number;    // Nominal: 50.0 Hz
  };

  hydraulics: {
    dischargeFlowLps: number;    // Litres per second (Ultrasonic time-of-flight)
    deliveryPressureBar: number; // Bar (4-20mA pressure transducer)
    suctionVacuumBar: number;    // Bar gauge
    intakeWaterLevelMeters: number; // Level gauge in reservoir/river reach
  };

  mechanicalHealth: {
    motorWindingTempC: number;   // PT100 RTD (°C)
    pumpBearingTempC: number;
    vibrationRmsMmSec: number;   // Tri-axial accelerometer (ISO 10816-3)
  };

  // Layer 2 Edge State & Safety Interlocks
  edgeState: {
    contactorState: 'open' | 'closed';
    safetyInterlockTripped: boolean;
    tripReason?: string;
    offlineBufferDepth: number; // Packets queued in SPIFFS flash
    localManualOverride: boolean;
  };

  // Transmission metadata
  transport: 'WiFi_LAN' | 'GSM_4G' | 'LoRaWAN';
  rssiDbm: number;
}

export function validateEdgePacket(packet: EdgeSensorPacket): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (packet.electrical.voltagePhaseA < 320 || packet.electrical.voltagePhaseA > 480) {
    errors.push(`Severe voltage irregularity: ${packet.electrical.voltagePhaseA}V`);
  }

  if (packet.mechanicalHealth.motorWindingTempC > 85) {
    errors.push(`Critical motor over-temperature: ${packet.mechanicalHealth.motorWindingTempC}°C`);
  }

  if (packet.mechanicalHealth.vibrationRmsMmSec > 7.1) {
    errors.push(`Severe mechanical vibration exceeds ISO 10816 limit: ${packet.mechanicalHealth.vibrationRmsMmSec} mm/s`);
  }

  return { valid: errors.length === 0, errors };
}
