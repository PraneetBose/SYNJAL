# JalSetu External Integrations & Service Providers

## 1. Supabase (Database, Auth, Storage, RLS)
- **Role:** Production Relational Backend & User Authentication
- **Configuration (.env):**
  - `NEXT_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (Server-Side Only)
- **Migrations:** Applied via `supabase/migrations/001_initial_schema.sql` and `supabase/seed/seed.sql`.

---

## 2. Google Gemini API (AI Copilot)
- **Role:** Context-aware, role-governed agricultural and engineering assistant.
- **Security Rule:** The Gemini API key is **never exposed in the client applications**. All queries route through server-side authorization envelopes in `services/intelligence/copilot/geminiCopilotService.ts`.
- **Configuration (.env):**
  - `GEMINI_API_KEY`
  - `GEMINI_MODEL="gemini-1.5-pro"`

---

## 3. Brevo (Transactional Email Dispatch)
- **Role:** Secure invitation tokens for officers and operators, emergency weather alerts, and password reset workflows.
- **Adapter Location:** `services/intelligence/brevo/brevoService.ts`
- **Security Rule:** Plaintext passwords are never emailed. Invitation tokens expire in 7 days and require mandatory onboarding upon activation.
- **Configuration (.env):**
  - `BREVO_API_KEY`
  - `BREVO_SENDER_EMAIL="noreply@jalsetu.odisha.gov.in"`
  - `BREVO_SENDER_NAME="JalSetu Lift Irrigation Odisha"`

---

## 4. Earth Observation & Weather Adapters
- **Copernicus Sentinel-2:** Sentinel Hub / Planetary Computer L2A optical imagery provider. Used for 10m NDVI, NDWI, EVI canopy indices with automated cloud-masking.
- **Weather Adapter:** India Meteorological Department (IMD) / Open-Meteo multi-ensemble precipitation, temperature, wind, and Bay of Bengal low-pressure cyclone tracking.
