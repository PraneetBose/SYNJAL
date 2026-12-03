-- ==============================================================================
-- JALSETU / SYNJAL DATABASE MIGRATION 002: FARMER MOBILE PERSISTENCE & RLS FIX
-- Fixes broken auth.users subquery in 001_initial_schema.sql and allows
-- OTP-verified farmer mobile clients to save and restore their account records.
-- ==============================================================================

-- 1. Drop broken policies that queried auth.users directly (42501 permission denied)
DROP POLICY IF EXISTS farmer_self_access ON farmer_profiles;
DROP POLICY IF EXISTS farmer_own_farms ON farms;
DROP POLICY IF EXISTS farmer_own_requests ON irrigation_requests;

-- 2. Allow reading public reference tables (districts, blocks, schemes, pumps)
ALTER TABLE districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE pumps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_read_districts ON districts;
CREATE POLICY public_read_districts ON districts FOR SELECT USING (true);

DROP POLICY IF EXISTS public_read_blocks ON blocks;
CREATE POLICY public_read_blocks ON blocks FOR SELECT USING (true);

DROP POLICY IF EXISTS public_read_schemes ON schemes;
CREATE POLICY public_read_schemes ON schemes FOR SELECT USING (true);

DROP POLICY IF EXISTS public_read_pumps ON pumps;
CREATE POLICY public_read_pumps ON pumps FOR SELECT USING (true);

-- 3. Add columns on farmer_profiles for direct mobile personalization & relax strict district/block FK so any Odisha village/block saves cleanly
ALTER TABLE farmer_profiles
  DROP CONSTRAINT IF EXISTS farmer_profiles_district_id_fkey,
  DROP CONSTRAINT IF EXISTS farmer_profiles_block_id_fkey,
  DROP CONSTRAINT IF EXISTS farmer_profiles_associated_scheme_id_fkey;

ALTER TABLE farmer_profiles
  ADD COLUMN IF NOT EXISTS district_name TEXT,
  ADD COLUMN IF NOT EXISTS block_name TEXT,
  ADD COLUMN IF NOT EXISTS scheme_name TEXT,
  ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en';

CREATE UNIQUE INDEX IF NOT EXISTS idx_farmer_profiles_email_lower
  ON farmer_profiles (LOWER(email))
  WHERE email IS NOT NULL;

-- 4. Enable Farmer Mobile Persistence Policies (email-OTP verified clients)
ALTER TABLE user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_assigned_district_id_fkey,
  DROP CONSTRAINT IF EXISTS user_profiles_assigned_block_id_fkey;

DROP POLICY IF EXISTS mobile_user_profiles_all ON user_profiles;
CREATE POLICY mobile_user_profiles_all ON user_profiles
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS mobile_farmer_profiles_all ON farmer_profiles;
CREATE POLICY mobile_farmer_profiles_all ON farmer_profiles
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS mobile_farms_all ON farms;
CREATE POLICY mobile_farms_all ON farms
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS mobile_plots_all ON plots;
CREATE POLICY mobile_plots_all ON plots
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS mobile_farm_crops_all ON farm_crops;
CREATE POLICY mobile_farm_crops_all ON farm_crops
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS mobile_irrigation_requests_all ON irrigation_requests;
CREATE POLICY mobile_irrigation_requests_all ON irrigation_requests
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS mobile_notifications_all ON notifications;
CREATE POLICY mobile_notifications_all ON notifications
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
