# JalSetu API & Communication Interfaces

## 1. Internal Application API Routes

### A. Gemini AI Copilot Endpoint
- **URL:** `POST /api/copilot`
- **Access:** Authenticated Session Required
- **Request Body:**
  ```json
  {
    "userSession": {
      "userId": "u_officer_001",
      "role": "officer",
      "fullName": "Er. Soumya Ranjan Das",
      "assignedDistrictId": "sambalpur",
      "assignedSchemeIds": ["scheme_hirakud_01"],
      "language": "en"
    },
    "prompt": "Summarize this month's water-energy audit for Hirakud Scheme",
    "language": "en"
  }
  ```
- **Response:**
  ```json
  {
    "answer": "Water-Energy Audit Summary for Mahanadi Right Bank Lift Irrigation Scheme Unit 1: Specific energy consumption is 0.260 kWh per 1,000 Litres...",
    "odiaAnswer": "ଜଳ-ଶକ୍ତି ଅଡିଟ ସାରାଂଶ: ନିର୍ଦ୍ଦିଷ୍ଟ ଶକ୍ତି ଖର୍ଚ୍ଚ ହାର ୦.୨୬୦ କିଲୋୱାଟ-ଘଣ୍ଟା ପ୍ରତି ୧,୦୦୦ ଲିଟର...",
    "toolsExecuted": ["get_water_energy_audit"],
    "authorizedContextSummary": "Supervisory Jurisdiction: OLIS-SBP-001 • Metered ultrasonic intake & tail Parshall flume",
    "dataClassification": "authorized_records_consulted"
  }
  ```

---

## 2. Edge Controller REST & WebSocket Interfaces (Port 8080)

| Endpoint | Method | Function |
| :--- | :--- | :--- |
| `/` | `GET` | Layer 4 Local Operator Monitoring HTML Dashboard (No Internet Required) |
| `/api/telemetry` | `GET` | Real-time JSON telemetry packet (Amps, Volts, Flow, Temp, Pressure) |
| `/api/emergency-stop` | `POST` | Hardware Safety Interlock Trip & Contactor De-energization |
