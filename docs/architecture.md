# JalSetu System Architecture & 5-Layer Edge Computing Model

**Project Name:** JalSetu  
**Tagline:** Smarter Water. Better Farming.  
**Full Title:** Intelligent Lift Irrigation Management and Water-Energy Audit Platform for Odisha  
**Problem Statement:** TX-AGR-03 — Intelligent Pump Scheduling and Water Audit Copilot for Odisha's Lift Irrigation Schemes

---

## 1. System Overview & Dual-Platform Architecture

JalSetu is architected around two dedicated platforms sharing a common backend:
1. **Farmer Mobile Application (Android & iOS Only):** React Native, Expo, TypeScript, Expo Router. Dedicated native smartphone experience featuring mandatory onboarding, unique sequential Farmer ID (`JAL-OD-000001`), crop calendar, water requests, Sentinel-2 vegetation condition, weather/cyclone advisories, bilingual Gemini Copilot (Odia/English), and offline-first SQLite/AsyncStorage synchronization.
2. **Official Web Portal (Officers, Operators, Administrators):** Next.js 14, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, and Zod. Role-based routing covering the Irrigation Officer Portal, Pump Operator Console, and Super Admin Governance.

---

## 2. Five-Layer Edge Computing Architecture

```
+-------------------------------------------------------------------------+
| Layer 5: Central Cloud & Department View (Supabase, Next.js, Dashboards)|
|   - Centralized Water-Energy Audits (kWh / 1,000L)                      |
|   - Multi-Scheme Health Scores & Savings Counter                        |
|   - Historical Telemetry Ingestion & Remote Advisory Sync               |
+-------------------------------------------------------------------------+
                                    ▲
                   (Cellular 4G / Wi-Fi / LoRaWAN Sync)
                                    ▼
+-------------------------------------------------------------------------+
| Layer 4: Local Operator Monitoring (No Internet Required)               |
|   - ESP32 Embedded SoftAP Web Server (192.168.4.1)                     |
|   - Tablet / Smartphone Local Wi-Fi Access                              |
|   - Real-Time Motor Electrical & Hydraulic Gauges                       |
|   - Local Emergency Stop Manual Override Trigger                        |
+-------------------------------------------------------------------------+
                                    ▲
                                    ▼
+-------------------------------------------------------------------------+
| Layer 3: Safety & Smart Pump Protection Interlocks                      |
|   - Optocoupled Contactor Coil Relay Isolation                          |
|   - Zero Autonomous High-Voltage Actuation (Manual Confirmation Enforced)|
|   - Hardware E-Stop Input & Mechanical Feedback Contacts                |
+-------------------------------------------------------------------------+
                                    ▲
                                    ▼
+-------------------------------------------------------------------------+
| Layer 2: Edge Computing & Local Intelligence (ESP32 Controller)         |
|   - Local Rules Engine (Dry Run Detection: Flow < 15 L/s with Load > 20A)|
|   - Thermal Overload Protection (> 80°C Winding Cutoff)                 |
|   - SPIFFS Circular Flash Memory Queue for Offline Data Resilience       |
|   - Sensor Fault & Out-of-Bounds Detection                              |
+-------------------------------------------------------------------------+
                                    ▲
                                    ▼
+-------------------------------------------------------------------------+
| Layer 1: Field Data Collection & Physical Telemetry                     |
|   - Analog Current Transformers (Phase A/B/C Amps RMS)                  |
|   - Line Voltage Conditioning (415V Three-Phase AC)                     |
|   - Ultrasonic Transit-Time Flow Meter (Discharge Litres/sec)           |
|   - 4-20mA Delivery Pressure Transducer (0-6 Bar)                       |
|   - PT100 RTD Motor Core & Bearing Temperature Sensors                  |
|   - Tri-Axial Accelerometer (ISO 10816-3 Vibration RMS mm/s)           |
|   - Reservoir / Intake River Level Hydrostatic Sensor                   |
+-------------------------------------------------------------------------+
```

---

## 3. Mathematical Pump Scheduling Engine (MILP)

JalSetu enforces a strict separation between Generative AI and numerical optimization:
- **Solver Principles:** Formulated as a Mixed-Integer Linear Program (MILP) constraint satisfaction problem.
- **Objective:** Minimize total electrical energy costs under Time-of-Day (TOD) tariffs while satisfying critical crop growth stage water demands.
- **TOD Tariffs (Odisha Electricity Regulatory Commission):**
  - **Off-Peak (22:00 – 06:00):** ₹4.20 / kWh (Prioritized for bulk reservoir pumping)
  - **Normal (06:00 – 18:00):** ₹5.50 / kWh
  - **Peak (18:00 – 22:00):** ₹7.50 / kWh (High-load penalties applied)
- **Constraint Handling:** Maximum continuous runtime (12 hours to prevent winding fatigue), feeder canal conveyance capacities, and weather-aware postponement rules (deferring routine watering if rainfall > 25mm is forecast within 24 hours).

---

## 4. Satellite-Assisted Agricultural Intelligence

- **Core Earth Observation Sensor:** Sentinel-2 L2A (Copernicus 10m spatial resolution, 5-day revisit cycle).
- **Computed Spectral Indices:**
  - **NDVI (Normalized Difference Vegetation Index):** Reflects canopy photosynthetic activity and vegetative vigor.
  - **NDWI (Normalized Difference Water Index):** Reflects surface canopy moisture and vegetation liquid water content.
  - **EVI (Enhanced Vegetation Index):** Atmospherically corrected index responsive in high-biomass canopy stages.
- **Scientific Safeguard:** Satellite indices represent top-of-canopy reflectance across extensive command areas, reducing the need for costly physical probes in every field. **They do not directly measure root-zone soil moisture.** Physical in-situ probes are positioned at reference calibration plots.
