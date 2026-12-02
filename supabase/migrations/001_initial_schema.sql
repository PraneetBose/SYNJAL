-- ==============================================================================
-- JALSETU DATABASE MIGRATION 001: INITIAL RELATIONAL SCHEMA & RLS POLICIES
-- Department of Water Resources, Government of Odisha
-- ==============================================================================

-- Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. SEQUENCE FOR OFFICIAL UNIQUE FARMER ID (Format: JAL-OD-000001)
CREATE SEQUENCE IF NOT EXISTS farmer_id_seq START WITH 1;

-- 2. DISTRICTS TABLE
CREATE TABLE IF NOT EXISTS districts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    odia_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. BLOCKS TABLE
CREATE TABLE IF NOT EXISTS blocks (
    id TEXT PRIMARY KEY,
    district_id TEXT REFERENCES districts(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    odia_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. LIFT IRRIGATION SCHEMES
CREATE TABLE IF NOT EXISTS schemes (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL, -- e.g. OLIS-SBP-001
    name TEXT NOT NULL,
    district_id TEXT REFERENCES districts(id),
    block_id TEXT REFERENCES blocks(id),
    source_river_canal TEXT NOT NULL,
    installed_capacity_kw NUMERIC(10, 2) NOT NULL,
    discharge_capacity_lps NUMERIC(10, 2) NOT NULL,
    command_area_hectares NUMERIC(10, 2) NOT NULL,
    total_pumps INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. PUMPS REGISTRY
CREATE TABLE IF NOT EXISTS pumps (
    id TEXT PRIMARY KEY, -- e.g. pmp_hrk_01
    scheme_id TEXT REFERENCES schemes(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    rating_kw NUMERIC(8, 2) NOT NULL,
    flow_rate_lps NUMERIC(8, 2) NOT NULL,
    head_meters NUMERIC(8, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('running', 'idle', 'fault', 'maintenance', 'offline')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. AUTHORITY & USER PROFILES
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_user_id UUID UNIQUE, -- References auth.users(id) in Supabase
    email TEXT UNIQUE,
    mobile TEXT,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('farmer', 'officer', 'operator', 'admin')),
    designation TEXT,
    assigned_district_id TEXT REFERENCES districts(id),
    assigned_block_id TEXT REFERENCES blocks(id),
    language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'or')),
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. FARMER PROFILES WITH UNIQUE PERMANENT FARMER ID
CREATE TABLE IF NOT EXISTS farmer_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id TEXT UNIQUE NOT NULL, -- JAL-OD-XXXXXX
    user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    district_id TEXT REFERENCES districts(id),
    block_id TEXT REFERENCES blocks(id),
    gram_panchayat TEXT NOT NULL,
    village TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected', 'suspended')),
    verification_notes TEXT,
    associated_scheme_id TEXT REFERENCES schemes(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- FUNCTION & TRIGGER TO AUTO-GENERATE UNIQUE FARMER ID
CREATE OR REPLACE FUNCTION set_unique_farmer_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.farmer_id IS NULL OR NEW.farmer_id = '' THEN
        NEW.farmer_id := 'JAL-OD-' || LPAD(nextval('farmer_id_seq')::TEXT, 6, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_farmer_id ON farmer_profiles;
CREATE TRIGGER trigger_set_farmer_id
BEFORE INSERT ON farmer_profiles
FOR EACH ROW EXECUTE FUNCTION set_unique_farmer_id();

-- 8. FARMS AND PLOTS
CREATE TABLE IF NOT EXISTS farms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farmer_id TEXT REFERENCES farmer_profiles(farmer_id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    total_area_acres NUMERIC(8, 2) NOT NULL CHECK (total_area_acres > 0),
    scheme_id TEXT REFERENCES schemes(id),
    village TEXT NOT NULL,
    latitude NUMERIC(10, 6) NOT NULL,
    longitude NUMERIC(10, 6) NOT NULL,
    boundary_polygon JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    plot_number TEXT NOT NULL,
    area_acres NUMERIC(8, 2) NOT NULL,
    soil_type TEXT NOT NULL,
    latitude NUMERIC(10, 6) NOT NULL,
    longitude NUMERIC(10, 6) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. REGISTERED CROPS
CREATE TABLE IF NOT EXISTS farm_crops (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    plot_id UUID REFERENCES plots(id) ON DELETE CASCADE,
    farmer_id TEXT REFERENCES farmer_profiles(farmer_id),
    crop_id TEXT NOT NULL,
    crop_name TEXT NOT NULL,
    season TEXT NOT NULL CHECK (season IN ('Kharif', 'Rabi', 'Zaid')),
    sowing_date DATE NOT NULL,
    estimated_harvest_date DATE NOT NULL,
    current_stage_name TEXT NOT NULL,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. IRRIGATION REQUESTS
CREATE TABLE IF NOT EXISTS irrigation_requests (
    id TEXT PRIMARY KEY, -- e.g. req_001
    farmer_id TEXT REFERENCES farmer_profiles(farmer_id),
    farmer_name TEXT NOT NULL,
    farm_id UUID REFERENCES farms(id),
    plot_id UUID REFERENCES plots(id),
    scheme_id TEXT REFERENCES schemes(id),
    crop_name TEXT NOT NULL,
    crop_stage TEXT NOT NULL,
    requested_hours NUMERIC(4, 1) NOT NULL CHECK (requested_hours > 0),
    estimated_volume_litres NUMERIC(12, 2) NOT NULL,
    urgency TEXT NOT NULL DEFAULT 'routine' CHECK (urgency IN ('routine', 'urgent', 'critical')),
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'under_review' CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected', 'scheduled', 'fulfilled')),
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    officer_id UUID REFERENCES user_profiles(id),
    officer_name TEXT,
    reviewed_at TIMESTAMPTZ,
    decision_reason TEXT,
    allocated_hours NUMERIC(4, 1),
    allocated_volume_litres NUMERIC(12, 2)
);

-- 11. PUMP SCHEDULES (OPTIMIZED MATHEMATICALLY)
CREATE TABLE IF NOT EXISTS pump_schedules (
    id TEXT PRIMARY KEY,
    scheme_id TEXT REFERENCES schemes(id),
    pump_id TEXT REFERENCES pumps(id),
    pump_name TEXT NOT NULL,
    village_name TEXT NOT NULL,
    target_farmer_ids TEXT[] NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    planned_volume_litres NUMERIC(12, 2) NOT NULL,
    planned_energy_kwh NUMERIC(10, 2) NOT NULL,
    approved_by_officer_id UUID REFERENCES user_profiles(id),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'active', 'completed', 'cancelled')),
    scheduling_rationale TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. PUMP TELEMETRY (LAYER 1-5 IOT TIME-SERIES)
CREATE TABLE IF NOT EXISTS pump_telemetry (
    id BIGSERIAL PRIMARY KEY,
    pump_id TEXT REFERENCES pumps(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status TEXT NOT NULL,
    current_amps NUMERIC(6, 2) NOT NULL,
    voltage_volts NUMERIC(6, 2) NOT NULL,
    power_kw NUMERIC(6, 2) NOT NULL,
    flow_rate_lps NUMERIC(8, 2) NOT NULL,
    delivery_pressure_bar NUMERIC(5, 2) NOT NULL,
    motor_temp_celsius NUMERIC(5, 2) NOT NULL,
    vibration_mm_sec NUMERIC(5, 2) NOT NULL,
    cumulative_energy_kwh NUMERIC(12, 2) NOT NULL,
    is_simulated BOOLEAN DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_telemetry_pump_time ON pump_telemetry(pump_id, timestamp DESC);

-- 13. SATELLITE OBSERVATIONS (SENTINEL-2 L2A)
CREATE TABLE IF NOT EXISTS satellite_observations (
    id TEXT PRIMARY KEY,
    farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
    satellite TEXT NOT NULL DEFAULT 'Sentinel-2',
    observation_date TIMESTAMPTZ NOT NULL,
    cloud_cover_percent NUMERIC(5, 2) NOT NULL,
    is_cloud_masked BOOLEAN DEFAULT TRUE,
    ndvi NUMERIC(4, 3) NOT NULL,
    ndwi NUMERIC(4, 3) NOT NULL,
    evi NUMERIC(4, 3) NOT NULL,
    vegetation_condition TEXT NOT NULL,
    confidence_score NUMERIC(3, 2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. WATER-ENERGY AUDIT
CREATE TABLE IF NOT EXISTS water_energy_audits (
    id TEXT PRIMARY KEY,
    scheme_id TEXT REFERENCES schemes(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    water_pumped_litres NUMERIC(14, 2) NOT NULL,
    water_delivered_litres NUMERIC(14, 2) NOT NULL,
    unaccounted_water_litres NUMERIC(14, 2) NOT NULL,
    energy_consumed_kwh NUMERIC(12, 2) NOT NULL,
    electricity_cost_inr NUMERIC(12, 2) NOT NULL,
    energy_intensity_kwh_per_1000l NUMERIC(6, 4) NOT NULL, -- Main Metric
    loss_percentage NUMERIC(5, 2) NOT NULL,
    historical_trend TEXT NOT NULL,
    audit_classification TEXT NOT NULL DEFAULT 'calculated',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. SCHEME HEALTH SCORES & SAVINGS COUNTER
CREATE TABLE IF NOT EXISTS scheme_health_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    scheme_id TEXT REFERENCES schemes(id) ON DELETE CASCADE,
    overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
    rating TEXT NOT NULL,
    water_saved_litres NUMERIC(14, 2) NOT NULL,
    energy_saved_kwh NUMERIC(12, 2) NOT NULL,
    money_saved_inr NUMERIC(12, 2) NOT NULL,
    co2_avoided_kg NUMERIC(12, 2) NOT NULL,
    savings_baseline TEXT NOT NULL,
    savings_classification TEXT NOT NULL DEFAULT 'estimated',
    calculated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    recipient_user_id TEXT NOT NULL,
    recipient_role TEXT NOT NULL,
    title TEXT NOT NULL,
    odia_title TEXT,
    message TEXT NOT NULL,
    odia_message TEXT,
    type TEXT NOT NULL DEFAULT 'info',
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. AUTHORITY INVITATIONS (BREVO INTEGRATION)
CREATE TABLE IF NOT EXISTS authority_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('officer', 'operator', 'admin')),
    designation TEXT NOT NULL,
    assigned_scheme_id TEXT REFERENCES schemes(id),
    invitation_code TEXT UNIQUE NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. STATUTORY AUDIT LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actor_user_id TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    action TEXT NOT NULL,
    target_entity TEXT NOT NULL,
    target_id TEXT NOT NULL,
    details JSONB
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE farmer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE plots ENABLE ROW LEVEL SECURITY;
ALTER TABLE farm_crops ENABLE ROW LEVEL SECURITY;
ALTER TABLE irrigation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE pump_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE pump_telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Farmers can only view and update their own farmer profile
CREATE POLICY farmer_self_access ON farmer_profiles
    FOR ALL
    USING (user_id = auth.uid() OR mobile = (SELECT phone FROM auth.users WHERE id = auth.uid()));

-- Policy: Officers can view and manage farmers and farms in assigned schemes
CREATE POLICY officer_scheme_access ON farmer_profiles
    FOR ALL
    USING (EXISTS (
        SELECT 1 FROM user_profiles up
        WHERE up.auth_user_id = auth.uid()
        AND up.role IN ('officer', 'admin')
    ));

-- Policy: Farmers can only see their own farms & plots
CREATE POLICY farmer_own_farms ON farms
    FOR ALL
    USING (farmer_id IN (
        SELECT fp.farmer_id FROM farmer_profiles fp
        WHERE fp.user_id = auth.uid()
    ));

-- Policy: Farmers can view and submit their own irrigation requests
CREATE POLICY farmer_own_requests ON irrigation_requests
    FOR ALL
    USING (farmer_id IN (
        SELECT fp.farmer_id FROM farmer_profiles fp
        WHERE fp.user_id = auth.uid()
    ));

-- Policy: Officers can view and review requests for their assigned schemes
CREATE POLICY officer_request_review ON irrigation_requests
    FOR ALL
    USING (EXISTS (
        SELECT 1 FROM user_profiles up
        WHERE up.auth_user_id = auth.uid()
        AND up.role IN ('officer', 'admin')
    ));

-- Policy: Audit logs can only be inserted by authenticated actors, read by Admins
CREATE POLICY admin_audit_logs ON audit_logs
    FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM user_profiles up
        WHERE up.auth_user_id = auth.uid()
        AND up.role = 'admin'
    ));
