# SYNJAL (ସିନ୍‌ଜଳ)

### Smart Yield Network for Irrigation & Agriculture Logistics

[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS%20%7C%20Next.js%20Web-23865A?style=flat-square)](#system-architecture)
[![Mobile](https://img.shields.io/badge/Mobile-React%20Native%20%2B%20Expo%2052-123D2C?style=flat-square)](#a-farmer-mobile-application-android--ios)
[![Database](https://img.shields.io/badge/Backend-Supabase%20PostgreSQL%20%2B%20RLS-3ECF8E?style=flat-square)](#database-architecture--schema)
[![Tests](https://img.shields.io/badge/Core%20Tests-10%2F10%20Passing-123D2C?style=flat-square)](#automated-test-suite)

> **Irrigation • Crop Health • Sustainable Farming**  
> **Problem Statement:** `TX-AGR-03` — *Intelligent Pump Scheduling and Water Audit Copilot for Odisha's Lift Irrigation Schemes*

SYNJAL is an intelligent, satellite-assisted lift irrigation management, mathematical pump optimization, and water-energy audit platform designed for Odisha's state-operated lift irrigation schemes. Rather than requiring expensive physical soil sensors in every field, SYNJAL combines **Sentinel-2 optical crop monitoring**, **IMD/Open-Meteo agro-weather forecasts**, **Time-of-Day (TOD) pump scheduling**, and a **5-layer offline-first IoT edge architecture** into a unified farmer mobile app and authority operations portal.

---

## Prebuilt Android APK

A ready-to-install production Android Release APK is included at the repository root:

- **[`SYNJAL-Farmer-Release.apk`](./SYNJAL-Farmer-Release.apk)** (`62 MB`, Android 7.0+ / Target SDK 34, Package: `gov.odisha.waterresources.jalsetu`)

> **Security Note on Repository vs. APK:** Zero API keys, SMTP/Brevo credentials, or Supabase private secrets are stored in this repository's source files or `.env.example`. The prebuilt [`SYNJAL-Farmer-Release.apk`](./SYNJAL-Farmer-Release.apk) was compiled cleanly with environment configuration injected at bundle time so testers can install and evaluate the mobile app immediately, while self-hosted developers supply their own `.env` variables from [`.env.example`](./.env.example).

---

## Table of Contents

1. [Core Innovations & Features](#core-innovations--features)
2. [System Architecture & 5-Layer IoT Edge Model](#system-architecture--5-layer-iot-edge-model)
3. [End-to-End Application Workflows](#end-to-end-application-workflows)
4. [Dual-Platform Modules](#dual-platform-modules)
5. [Database Architecture & Schema](#database-architecture--schema)
6. [Mathematical Optimization & Audit Formulas](#mathematical-optimization--audit-formulas)
7. [Repository Structure](#repository-structure)
8. [Complete Setup & Installation Guide](#complete-setup--installation-guide)
9. [Building the Android Release APK](#building-the-android-release-apk)
10. [Automated Test Suite](#automated-test-suite)
11. [Scientific & Hardware Safety Guardrails](#scientific--hardware-safety-guardrails)

---

## Core Innovations & Features

- **Satellite-Assisted Crop Condition Monitoring:** Uses Copernicus **Sentinel-2 L2A** optical indices (`NDVI`, `NDWI`, `EVI` with cloud masking) plus Odisha crop calendars to monitor vegetation vigor and water stress across large command areas without requiring soil sensors in every plot.
- **Intelligent TOD Pump Scheduling (MILP Engine):** Schedules lift pumps into off-peak electricity tariff windows (`₹3.20/kWh` off-peak vs. `₹7.50/kWh` peak) while automatically postponing routine pumping when `> 10 mm` rainfall is forecast.
- **Water-Energy Audit & Scheme Health Scoring:** Continuously tracks Specific Energy Consumption (`kWh / 1,000 Litres`), canal conveyance loss %, CEA grid carbon mitigation (`0.82 kg CO₂e / kWh`), and composite Scheme Health Scores (`0–100`).
- **Predictive Pump Fleet Diagnostics:** Evaluates motor current draw, winding temperature, delivery pressure, and ISO 10816-3 vibration RMS (`mm/s`) to surface maintenance alerts before motor burnouts.
- **Bilingual Single-Language Experience (English / ଓଡ଼ିଆ):** Strict single-language mode selectable on onboarding and Settings—never cluttering labels with mixed scripts.
- **Multimodal SYNJAL Agro AI with Camera Drop:** Floating fluidic AI assistant accessible above the Liquid Glass pill navbar, supporting text queries and live camera/gallery crop/field photo inspection.

---

## System Architecture & 5-Layer IoT Edge Model

```mermaid
flowchart TB
    subgraph L5["Layer 5: Central Cloud & Applications (Supabase + Next.js + Expo Mobile)"]
        MOB["SYNJAL Farmer App (Android & iOS)\nOnboarding, GPS, 14-Day Calendar, AI Vision, Unit Ticker"]
        WEB["Official Authority Web Portal (Next.js 14)\nOfficer, Pump Operator & Super Admin Portals"]
        ENG["Intelligence Engines (TypeScript)\nMILP Pump Scheduler • Water-Energy Audit • Agro AI"]
        DB[("Supabase PostgreSQL + Auth + RLS\n18 Relational Tables & Audit Logs")]
        SAT["External Feeds\nSentinel-2 L2A • IMD Weather • Brevo OTP"]
        MOB <--> DB
        WEB <--> ENG
        ENG <--> DB
        SAT --> ENG
    end

    subgraph L4["Layer 4: Local Operator Monitoring (Offline Ready)"]
        AP["ESP32 SoftAP Local Web Dashboard (192.168.4.1 / Port 8080)\nTablet/Phone Monitoring with Zero Internet Required"]
    end

    subgraph L3["Layer 3: Hardware Safety & Electrical Interlocks"]
        INT["Optocoupled Contactor Relays + Hardware E-Stop\nNo Autonomous High-Voltage Pump Actuation"]
    end

    subgraph L2["Layer 2: Edge Controller & Local Rules (ESP32 Firmware)"]
        MCU["Dry-Run Detection (Flow < 15 L/s & Load > 20A)\nThermal Cutoff (> 80°C) • SPIFFS Offline Queue"]
    end

    subgraph L1["Layer 1: Physical Pump House & Canal Sensors"]
        SENS["3-Phase Energy Meter (V, A, kWh) • Ultrasonic Flow Meter (L/s)\nPT100 Winding Temp • MEMS Vibration (mm/s) • Tail Weir Level"]
    end

    SENS --> MCU --> INT --> AP
    MCU <-->|"4G LTE / Wi-Fi MQTT & REST Sync"| L5
```

---

## End-to-End Application Workflows

### 1. Farmer Onboarding, Real Email OTP & Personalized Sync Workflow

```mermaid
sequenceDiagram
    actor Farmer
    participant App as SYNJAL Mobile App
    participant Brevo as Brevo SMTP API
    participant Supa as Supabase Auth & Postgres
    participant Local as On-Device Account Registry

    Farmer->>App: Launch App -> Choose Language (English / ଓଡ଼ିଆ)
    Farmer->>App: Tap "Register for SYNJAL ID" & Enter Email
    App->>Brevo: Dispatch 6-digit OTP to Farmer's Inbox
    Brevo-->>Farmer: Email OTP Delivered
    Farmer->>App: Enter OTP + Profile, Village, Scheme, Acreage & Crop
    App->>App: Generate Permanent Farmer ID (JAL-OD-XXXXXX)
    App->>Local: Persist Full Account Snapshot (Survives Logout)
    App->>Supa: auth.signUp() + Upsert farmer_profiles, farms, plots, farm_crops
    Farmer->>App: Tap Sign Out -> Active Session Cleared (Account Preserved)
    Farmer->>App: Sign Back In with Gmail + OTP -> Full Personalized Profile Restored
```

### 2. Irrigation Request, TOD Optimization & Pump Audit Workflow

```mermaid
flowchart LR
    A["Farmer Submits Water Request\n(Duration, Urgency, GPS Plot)"] --> B["Officer Portal Queue\n(Checks Crop Stage, NDVI & Weather)"]
    B -->|"Heavy Rain > 10mm"| C["Auto-Postpone Routine Pumping\n(Notify Farmer)"]
    B -->|"Approved"| D["MILP TOD Pump Scheduler\n(Allocates Off-Peak ₹3.20/kWh Slot)"]
    D --> E["Pump Operator Executes\n& Logs Start/Stop Events"]
    E --> F["Water-Energy Audit Engine\n(SEC kWh/1000L • Loss % • CO₂ Mitigated)"]
```

---

## Dual-Platform Modules

### A. Farmer Mobile Application (Android & iOS)
Located in [`apps/farmer-mobile`](./apps/farmer-mobile):
- **Cover & Language Selector ([`welcome.tsx`](./apps/farmer-mobile/app/welcome.tsx)):** Full-bleed illustrated SYNJAL cover with English / ଓଡ଼ିଆ dropdown selector.
- **Email OTP Authentication & Multi-Step Onboarding ([`login.tsx`](./apps/farmer-mobile/app/login.tsx), [`onboarding.tsx`](./apps/farmer-mobile/app/onboarding.tsx)):** Real transactional email OTP via Brevo, permanent `JAL-OD-XXXXXX` ID assignment, and persistent per-account synchronization.
- **Home Dashboard ([`home.tsx`](./apps/farmer-mobile/app/(tabs)/home.tsx)):**
  - Live GPS Field Location & Canal Command card (`expo-location`).
  - Dynamic **1x1 Electric Unit & Live Bill Ticker** (taps open [`energy-ticker.tsx`](./apps/farmer-mobile/app/energy-ticker.tsx) stock-style graph & TOD tariff breakdown) alongside a **1x1 Crop Pulse** tile.
  - Humidity/Weather summary & Sentinel-2 soil/canopy proxy gauge.
  - Interactive **14-Day Irrigation & Crop Calendar** with expandable daily activity checklists.
  - **Intelligent Pump Scheduling (TOD)** and **Water-Energy Audit & Pump Fleet** summary cards.
- **Fields & Crop Timeline ([`farm.tsx`](./apps/farmer-mobile/app/(tabs)/farm.tsx)):** Plot boundaries, acreage breakdown, and full Odisha crop calendar growth stages.
- **Weather & Satellite Radar ([`insights.tsx`](./apps/farmer-mobile/app/(tabs)/insights.tsx)):** 7-day basin forecast, Bay of Bengal cyclone warnings, and Sentinel-2 `NDVI`/`NDWI`/`EVI` metrics.
- **Irrigation Requests & Pump Audit ([`irrigation.tsx`](./apps/farmer-mobile/app/(tabs)/irrigation.tsx)):** Submit water requests and inspect full TOD tariff slabs, conveyance losses, and pump telemetry.
- **Liquid Glass Navbar & Fluidic Agro AI ([`_layout.tsx`](./apps/farmer-mobile/app/(tabs)/_layout.tsx), [`SynjalAiChatView.tsx`](./apps/farmer-mobile/src/components/SynjalAiChatView.tsx)):** Frosted pill navigation bar with a floating AI orb that expands fluidly into a multimodal chat assistant supporting **camera photo capture** and gallery drops.

### B. Official Authority Web Portal (Officers, Operators, Super Admins)
Located in [`apps/official-web`](./apps/official-web):
- **Irrigation Officer Portal:** Review farmer KYC & requests, approve/reject with mandatory reason, inspect satellite observations, generate/approve MILP pump schedules, and monitor water-energy audits & scheme health scores.
- **Pump Operator Portal:** Duty rosters, real-time electrical/hydraulic telemetry, start/stop operational logs, and fault reporting.
- **Super Admin Portal:** Invite authority users via secure tokenized email invitations, assign district/block/scheme jurisdictions, manage schemes & pumps, and audit immutable system logs.

---

## Database Architecture & Schema

The relational PostgreSQL schema is defined in [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) and [`supabase/migrations/002_farmer_mobile_persistence.sql`](./supabase/migrations/002_farmer_mobile_persistence.sql), with reference seed data in [`supabase/seed/seed.sql`](./supabase/seed/seed.sql).

### Entity-Relationship Diagram

```mermaid
erDiagram
    DISTRICTS ||--o{ BLOCKS : contains
    DISTRICTS ||--o{ SCHEMES : hosts
    BLOCKS ||--o{ SCHEMES : locates
    SCHEMES ||--o{ PUMPS : operates
    SCHEMES ||--o{ WATER_ENERGY_AUDITS : measures
    SCHEMES ||--o{ SCHEME_HEALTH_SCORES : evaluates
    SCHEMES ||--o{ PUMP_SCHEDULES : dispatches

    USER_PROFILES ||--o| FARMER_PROFILES : links
    FARMER_PROFILES ||--o{ FARMS : owns
    FARMER_PROFILES ||--o{ IRRIGATION_REQUESTS : submits
    FARMS ||--o{ PLOTS : subdivides
    FARMS ||--o{ FARM_CROPS : grows
    FARMS ||--o{ SATELLITE_OBSERVATIONS : tracks
    PUMPS ||--o{ PUMP_TELEMETRY : streams
    PUMPS ||--o{ PUMP_SCHEDULES : runs

    FARMER_PROFILES {
        uuid id PK
        text farmer_id UK "Auto: JAL-OD-XXXXXX"
        uuid user_id FK
        text full_name
        text mobile
        text email
        text district_name
        text block_name
        text village
        text associated_scheme_id
        text preferred_language
    }

    FARMS {
        uuid id PK
        text farmer_id FK
        text name
        numeric total_area_acres
        text scheme_id FK
        numeric latitude
        numeric longitude
    }

    IRRIGATION_REQUESTS {
        text id PK
        text farmer_id FK
        text scheme_id FK
        numeric requested_hours
        numeric estimated_volume_litres
        text urgency
        text status
        text decision_reason
    }

    PUMP_TELEMETRY {
        bigserial id PK
        text pump_id FK
        numeric current_amps
        numeric voltage_volts
        numeric power_kw
        numeric flow_rate_lps
        numeric motor_temp_celsius
        numeric vibration_mm_sec
        boolean is_simulated
    }
```

### Core Tables Overview

| Group | Tables | Purpose |
| :--- | :--- | :--- |
| **Geography & Assets** | `districts`, `blocks`, `schemes`, `pumps` | Odisha administrative hierarchy, lift schemes, and pump specifications |
| **Identity & Access** | `user_profiles`, `farmer_profiles`, `authority_invitations` | RBAC accounts, sequential `JAL-OD-XXXXXX` trigger, and tokenized invites |
| **Farms & Agronomy** | `farms`, `plots`, `farm_crops`, `satellite_observations` | Cultivated plots, GPS coordinates, crop sowing dates, and Sentinel-2 indices |
| **Operations & Audits** | `irrigation_requests`, `pump_schedules`, `pump_telemetry`, `water_energy_audits`, `scheme_health_scores` | Farmer demand queue, MILP schedules, 5-layer IoT readings, SEC audits, and CO₂ metrics |
| **Governance** | `notifications`, `audit_logs` | Bilingual user alerts and immutable administrative audit trails |

---

## Mathematical Optimization & Audit Formulas

1. **Specific Energy Consumption (SEC):**
   $$\text{SEC} = \frac{\text{Total Energy Consumed (kWh)}}{\text{Total Water Pumped (Litres)} / 1000} \quad (\text{Target Benchmark: } 0.280 \text{ kWh / 1,000 L})$$

2. **Conveyance / Distribution Loss Percentage:**
   $$\text{Loss \%} = \frac{\text{Water Pumped at Intake} - \text{Water Delivered at Outlets}}{\text{Water Pumped at Intake}} \times 100$$

3. **Carbon Emissions Avoided (CEA India Grid Factor):**
   $$\text{CO}_2\text{e Mitigated (kg)} = \text{Energy Saved (kWh)} \times 0.82$$

4. **Time-of-Day (TOD) Tariff Objective:**
   - **Off-Peak (`22:00 – 06:00`):** `₹3.20 / kWh` (`0.60x` multiplier — prioritized by solver)
   - **Normal (`06:00 – 18:00`):** `₹5.20 / kWh` (`1.00x` multiplier)
   - **Peak (`18:00 – 22:00`):** `₹7.50 / kWh` (`1.45x` multiplier — non-critical loads deferred)

---

## Repository Structure

```text
SYNJAL/
├── SYNJAL-Farmer-Release.apk          # Standalone Android Release APK (62 MB)
├── .env.example                       # Environment template (copy locally to .env)
├── package.json                       # Monorepo scripts & workspace root
├── apps/
│   ├── farmer-mobile/                 # React Native + Expo 52 Farmer App (Android/iOS)
│   │   ├── app/                       # Expo Router screens (Welcome, Login, Onboarding, Tabs, AI, Ticker)
│   │   ├── src/
│   │   │   ├── components/            # SynjalAiChatView & FluidAiChatModal (Camera/Gallery Vision)
│   │   │   ├── services/              # farmerDbService, storage, emailAuthService, geminiCopilotService, energyTicker
│   │   │   ├── shared/                # Types, Odisha districts/crops/schemes constants
│   │   │   └── theme/                 # Design tokens & single-language English/Odia i18n
│   │   └── android/                   # Native Android Gradle wrapper & manifest
│   └── official-web/                  # Next.js 14 Authority Web Portal
│       ├── app/                       # App Router pages & /api/copilot route
│       └── features/                  # Auth, state store, Supabase & UI components
├── services/
│   └── intelligence/                  # Shared MILP Scheduler, AI Copilot & Brevo services
├── edge/                              # 5-Layer IoT Edge Firmware (ESP32 C++) & Node.js Simulator
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql     # Core relational schema, triggers & base RLS
│   │   └── 002_farmer_mobile_persistence.sql  # Mobile persistence RLS & relaxed FK sync
│   └── seed/seed.sql                  # Odisha districts, schemes & pump reference data
├── docs/                              # Architecture, API, Database & Integration specs
└── test/jalsetu.test.mjs              # Unit tests for audits, MILP solver & RBAC copilot
```

---

## Complete Setup & Installation Guide

### 1. Prerequisites
- **Node.js** `>= 20.x` (required for native TypeScript stripping in `npm test`)
- **npm** `>= 10.x`
- **Supabase Project** (Free or Pro tier)
- **Brevo Account** (Transactional Email API v3 key for OTPs)
- **Android Build (Optional):** JDK 17 (`openjdk@17`), Android SDK (`compileSdk 35`, `buildTools 35.0.0`)

### 2. Configure Environment Variables
Copy the template file and fill in your own credentials locally (**never commit `.env` files**):

```bash
cp .env.example .env
cp .env.example apps/official-web/.env.local
cp .env.example apps/farmer-mobile/.env
```

Required variables:
- **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` *(server-side only)*
- **Brevo OTP:** `BREVO_API_KEY`, `EXPO_PUBLIC_BREVO_API_KEY`, `EXPO_PUBLIC_BREVO_SENDER_EMAIL`
- **AI Assistant:** `GEMINI_API_KEY` *(server)*, `EXPO_PUBLIC_AI_API_KEY` *(mobile)*

### 3. Initialize Supabase Database
Open your **Supabase Dashboard → SQL Editor** and run these files in order:
1. [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) — creates all 18 tables, `JAL-OD-XXXXXX` sequence trigger, and initial policies.
2. [`supabase/seed/seed.sql`](./supabase/seed/seed.sql) — populates Odisha districts, blocks, lift schemes, and pumps.
3. [`supabase/migrations/002_farmer_mobile_persistence.sql`](./supabase/migrations/002_farmer_mobile_persistence.sql) — fixes mobile `anon`/`authenticated` persistence RLS and allows custom Odisha village/block entries.

*(Optional in Supabase Dashboard → **Authentication → Sign In / Providers → Email**: disable **"Confirm email"** if you handle email verification exclusively through Brevo 6-digit OTPs.)*

### 4. Install Dependencies & Start Services

```bash
# Install root workspace dependencies
npm install

# Run Official Authority Web Portal (http://localhost:3000)
npm run web:dev

# Run IoT Layer-4 Edge Telemetry Simulator (http://localhost:8080)
npm run edge:simulator

# Run Farmer Mobile App in Expo Dev Mode
npm run mobile:start
```

---

## Building the Android Release APK

To compile a fresh standalone Android Release APK locally with your `.env` bundled:

```bash
cd apps/farmer-mobile
npm install --legacy-peer-deps
cd android
export JAVA_HOME=/opt/homebrew/opt/openjdk@17   # adjust for your OS
./gradlew assembleRelease --no-daemon
# Output APK: apps/farmer-mobile/android/app/build/outputs/apk/release/app-release.apk
```

---

## Automated Test Suite

Run the core engineering test suite (`10/10` tests covering SEC & conveyance loss calculations, TOD tariff multipliers, MILP schedule feasibility & rain-pause logic, role-governed AI isolation, and CEA CO₂ calculations):

```bash
npm test
```

---

## Scientific & Hardware Safety Guardrails

1. **Satellite Proxy Transparency:** Optical satellite indices (`NDVI`, `NDWI`, `EVI`) estimate canopy vigor and surface wetness to minimize per-field hardware cost; **satellite imagery does not directly measure root-zone soil moisture**.
2. **Prototype Telemetry Labeling:** Where physical RS-485 meters or IoT nodes are absent, simulated unit rates and telemetry feeds are explicitly labeled as **Simulated / Prototype**.
3. **Zero Autonomous High-Voltage Actuation:** Software schedules and alerts assist engineers and operators; motor contactors always require physical/local safety interlock confirmation.

---

*Built for Odisha's agricultural communities — **SYNJAL**: Smarter Water. Better Farming.*
