# JalSetu Database Architecture & Supabase RLS Specification

## 1. Relational Entity Relationship Architecture

The database is built on PostgreSQL (Supabase) using strong foreign-key constraints, UUID primary keys, and specialized sequence generators for statutory identification.

### Key Tables

| Table Name | Description | Key Constraints & Policies |
| :--- | :--- | :--- |
| `districts` | Odisha 30 administrative districts | Fixed reference data (`id`, `name`, `odia_name`) |
| `blocks` | Block administrative units | FK to `districts(id)` |
| `schemes` | Lift irrigation scheme installations | Unique statutory code (e.g. `OLIS-SBP-001`), capacity metrics |
| `pumps` | Registered pump sets per scheme | FK to `schemes(id)`, rating (kW), head (m), flow (L/s) |
| `user_profiles` | Departmental official accounts | Roles: `officer`, `operator`, `admin`. RLS protected |
| `farmer_profiles` | Registered agricultural beneficiaries | Unique sequence-generated `farmer_id` (`JAL-OD-XXXXXX`) |
| `farms` | Farm boundaries & command associations | Coordinates (Lat/Long), total area (acres), polygon JSONB |
| `plots` | Individual agricultural sub-plots | Soil classification, specific acreage |
| `farm_crops` | Crop cycle instances | Growth stage, sowing date, duration |
| `irrigation_requests`| Water requests from farmers | Status: `submitted`, `under_review`, `approved`, `rejected` |
| `pump_schedules` | Mathematical dispatch schedules | Slot times, volume, planned energy, officer sign-off |
| `pump_telemetry` | Time-series electrical & hydraulic data | Partitioned/indexed by `(pump_id, timestamp DESC)` |
| `satellite_observations` | Cloud-masked Sentinel-2 observations | NDVI, NDWI, EVI, confidence score, observation timestamp |
| `water_energy_audits` | Standardized water-energy balance | Specific energy consumption (`kWh / 1000L`), loss % |
| `scheme_health_scores`| Composite 100-point performance score | Factor breakdown, verified savings vs 2024 baseline |
| `audit_logs` | Statutory administrative audit trail | Immutable system log of all approvals, trips, and edits |

---

## 2. Unique Permanent Farmer ID Generation Trigger

```sql
CREATE SEQUENCE IF NOT EXISTS farmer_id_seq START WITH 1;

CREATE OR REPLACE FUNCTION set_unique_farmer_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.farmer_id IS NULL OR NEW.farmer_id = '' THEN
        NEW.farmer_id := 'JAL-OD-' || LPAD(nextval('farmer_id_seq')::TEXT, 6, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_farmer_id
BEFORE INSERT ON farmer_profiles
FOR EACH ROW EXECUTE FUNCTION set_unique_farmer_id();
```

---

## 3. Row Level Security (RLS) Authorization Rules

1. **Farmer Privacy Boundary:** Farmers can read and edit only their own records (`user_id = auth.uid()` or matching mobile phone). A farmer can never view another farmer's plot boundaries or PII.
2. **Officer Supervisory Jurisdiction:** Officers can access only the lift irrigation schemes and registered beneficiaries in their assigned district/block.
3. **Operator Telemetry Boundary:** Pump operators have telemetry logging access strictly for assigned pump house assets.
4. **Super Admin Audited Access:** Super Administrators have platform-wide access; all mutations generate immutable `audit_logs` entries.
