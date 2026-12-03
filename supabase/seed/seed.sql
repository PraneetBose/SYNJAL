-- ==============================================================================
-- JALSETU DATABASE SEED: ODISHA DISTRICTS, SCHEMES, PUMPS & INITIAL DATA
-- ==============================================================================

-- 1. Districts
INSERT INTO districts (id, name, odia_name) VALUES
('sambalpur', 'Sambalpur', 'ସମ୍ବଲପୁର'),
('bargarh', 'Bargarh', 'ବରଗଡ଼'),
('cuttack', 'Cuttack', 'କଟକ'),
('puri', 'Puri', 'ପୁରୀ'),
('ganjam', 'Ganjam', 'ଗଞ୍ଜାମ')
ON CONFLICT (id) DO NOTHING;

-- 2. Blocks
INSERT INTO blocks (id, district_id, name, odia_name) VALUES
('dhankauda', 'sambalpur', 'Dhankauda', 'ଧନକଉଡା'),
('attabira', 'bargarh', 'Attabira', 'ଅତାବିରା'),
('banki', 'cuttack', 'Banki', 'ବାଙ୍କୀ')
ON CONFLICT (id) DO NOTHING;

-- 3. Schemes
INSERT INTO schemes (id, code, name, district_id, block_id, source_river_canal, installed_capacity_kw, discharge_capacity_lps, command_area_hectares, total_pumps) VALUES
('scheme_hirakud_01', 'OLIS-SBP-001', 'Mahanadi Right Bank Lift Irrigation Scheme Unit 1', 'sambalpur', 'dhankauda', 'Mahanadi River / Hirakud Tail Reach', 150.0, 420.0, 340.0, 3),
('scheme_attabira_02', 'OLIS-BGR-004', 'Attabira Distributary Lift Cluster 4', 'bargarh', 'attabira', 'Bargarh Main Canal Lift Feeder', 110.0, 310.0, 260.0, 2),
('scheme_banki_01', 'OLIS-CTC-012', 'Mahanadi South Basin Lift Scheme - Banki', 'cuttack', 'banki', 'Mahanadi River Intake Works', 180.0, 500.0, 450.0, 3)
ON CONFLICT (id) DO NOTHING;

-- 4. Pumps
INSERT INTO pumps (id, scheme_id, name, rating_kw, flow_rate_lps, head_meters, status) VALUES
('pmp_hrk_01', 'scheme_hirakud_01', 'Pump 1 (VT-50HP)', 37.0, 140.0, 18.0, 'running'),
('pmp_hrk_02', 'scheme_hirakud_01', 'Pump 2 (VT-50HP)', 37.0, 140.0, 18.0, 'idle'),
('pmp_hrk_03', 'scheme_hirakud_01', 'Pump 3 (VT-75HP)', 55.0, 200.0, 20.0, 'fault'),
('pmp_atb_01', 'scheme_attabira_02', 'Pump A (Centrifugal 75HP)', 55.0, 155.0, 22.0, 'running'),
('pmp_atb_02', 'scheme_attabira_02', 'Pump B (Centrifugal 75HP)', 55.0, 155.0, 22.0, 'idle')
ON CONFLICT (id) DO NOTHING;

-- 5. Seed Initial Farmers
INSERT INTO farmer_profiles (id, farmer_id, full_name, mobile, email, address, district_id, block_id, gram_panchayat, village, verification_status, associated_scheme_id) VALUES
('a0000000-0000-0000-0000-000000000001', 'JAL-OD-000001', 'Baidyanath Pradhan', '9861234501', 'baidyanath@example.com', 'At/PO Kalamati', 'sambalpur', 'dhankauda', 'Kalamati', 'Kalamati', 'verified', 'scheme_hirakud_01'),
('a0000000-0000-0000-0000-000000000002', 'JAL-OD-000002', 'Subash Chandra Sahu', '9861234502', NULL, 'Godabhaga Canal Reach', 'bargarh', 'attabira', 'Godabhaga', 'Godabhaga', 'verified', 'scheme_attabira_02')
ON CONFLICT (farmer_id) DO NOTHING;

-- 6. Seed Farms
INSERT INTO farms (id, farmer_id, name, total_area_acres, scheme_id, village, latitude, longitude) VALUES
('b0000000-0000-0000-0000-000000000001', 'JAL-OD-000001', 'Kalamati North Field', 3.5, 'scheme_hirakud_01', 'Kalamati', 21.5280, 83.9820),
('b0000000-0000-0000-0000-000000000002', 'JAL-OD-000002', 'Godabhaga Reach Farm', 4.2, 'scheme_attabira_02', 'Godabhaga', 21.4110, 83.7840)
ON CONFLICT (id) DO NOTHING;
