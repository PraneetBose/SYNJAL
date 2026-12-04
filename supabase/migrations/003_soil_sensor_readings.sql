-- ==============================================================================
-- SYNJAL MIGRATION 003: LIVE SOIL MOISTURE SENSOR READINGS (ESP32 + YL-69/LM393)
-- Strictly additive standalone table for physical field soil probe telemetry.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.soil_sensor_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL DEFAULT 'ESP32-SOIL-01',
  farmer_id text,
  raw_adc integer NOT NULL,
  moisture_percent integer NOT NULL CHECK (moisture_percent BETWEEN 0 AND 100),
  is_dry_alert boolean NOT NULL DEFAULT false,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_soil_readings_device_time
  ON public.soil_sensor_readings (device_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_soil_readings_farmer_time
  ON public.soil_sensor_readings (farmer_id, recorded_at DESC);

ALTER TABLE public.soil_sensor_readings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS soil_readings_device_insert ON public.soil_sensor_readings;
CREATE POLICY soil_readings_device_insert ON public.soil_sensor_readings
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS soil_readings_read ON public.soil_sensor_readings;
CREATE POLICY soil_readings_read ON public.soil_sensor_readings
  FOR SELECT TO anon, authenticated USING (true);
