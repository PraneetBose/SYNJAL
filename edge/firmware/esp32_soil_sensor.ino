/**
 * ==============================================================================
 * SYNJAL LIVE SOIL SENSOR FIRMWARE (DOIT ESP32 DEVKIT V1 + YL-69/LM393)
 * Wiring (Left side of 30-pin ESP32 DevKit v1):
 *   LM393 VCC -> D27  (Pulsed 3.3V power prevents probe corrosion)
 *   LM393 GND -> GND
 *   LM393 AO  -> D34  (ADC1 pin: works cleanly while Wi-Fi is active)
 *   LM393 DO  -> D25  (Optional hardware dry/wet digital indicator)
 *   Status LED -> D2  (Built-in LED blinks on successful Supabase push)
 * ==============================================================================
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

// ====== 1. WIFI & SUPABASE CREDENTIALS (Fill before flashing) ======
const char* WIFI_SSID     = "YOUR_WIFI_OR_HOTSPOT_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

const char* SUPABASE_URL  = "https://kuooikmodqyqymhzbpud.supabase.co";
const char* SUPABASE_ANON = "YOUR_SUPABASE_ANON_KEY"; // Copy EXPO_PUBLIC_SUPABASE_ANON_KEY from .env

// Link reading to device + optional Farmer ID (leave "" to match any paired farmer)
const char* DEVICE_ID     = "ESP32-SOIL-01";
const char* FARMER_ID     = ""; // Optional: e.g. "JAL-OD-519866"

// ====== 2. HARDWARE PINS ======
const int PIN_SENSOR_POWER = 27; // D27 -> LM393 VCC
const int PIN_SENSOR_AO    = 34; // D34 -> LM393 AO
const int PIN_SENSOR_DO    = 25; // D25 -> LM393 DO (optional)
const int PIN_STATUS_LED   = 2;  // Onboard Blue LED

// ====== 3. CALIBRATED BENCHMARK VALUES ======
// Verified from serial bench test: 4095 air, ~3918 dry soil, ~1065-1100 water
const int DRY_ADC           = 3950;
const int WET_ADC           = 1080;
const int DRY_THRESHOLD_PCT = 30;

unsigned long lastSendMs = 0;
const unsigned long SEND_INTERVAL_MS = 10000; // Push every 10 seconds

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("Connecting WiFi: ");
  Serial.println(WIFI_SSID);
  WiFi.disconnect(true);
  delay(150);
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 30) {
    delay(400);
    Serial.print(".");
    tries++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("\n[OK] WiFi Connected! IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n[WARN] Could not connect. Nearby 2.4GHz WiFi networks visible to ESP32:");
    WiFi.disconnect(true);
    int n = WiFi.scanNetworks();
    if (n <= 0) {
      Serial.println("  (No 2.4GHz networks found - check Windows hotspot Band = 2.4 GHz!)");
    } else {
      for (int i = 0; i < n && i < 10; i++) {
        Serial.printf("  - \"%s\" (RSSI %d)\n", WiFi.SSID(i).c_str(), WiFi.RSSI(i));
      }
    }
    WiFi.scanDelete();
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_SENSOR_POWER, OUTPUT);
  pinMode(PIN_SENSOR_DO, INPUT);
  pinMode(PIN_STATUS_LED, OUTPUT);

  digitalWrite(PIN_SENSOR_POWER, LOW);
  digitalWrite(PIN_STATUS_LED, LOW);
  analogReadResolution(12); // 0 - 4095

  connectWiFi();
  Serial.println("=== SYNJAL Live Soil Sensor Started ===");
}

int readAveragedMoistureRaw() {
  digitalWrite(PIN_SENSOR_POWER, HIGH);
  delay(120); // Let LM393 op-amp settle

  long sum = 0;
  for (int i = 0; i < 10; i++) {
    sum += analogRead(PIN_SENSOR_AO);
    delay(10);
  }

  digitalWrite(PIN_SENSOR_POWER, LOW); // Cut power to avoid electrolysis corrosion
  return (int)(sum / 10);
}

int rawToMoisturePercent(int rawAdc) {
  int clamped = constrain(rawAdc, WET_ADC, DRY_ADC);
  return map(clamped, DRY_ADC, WET_ADC, 0, 100);
}

void pushToSupabase(int rawAdc, int moisturePct, bool isDryAlert) {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  if (WiFi.status() != WL_CONNECTED || String(SUPABASE_ANON) == "YOUR_SUPABASE_ANON_KEY") {
    return;
  }

  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;
  String endpoint = String(SUPABASE_URL) + "/rest/v1/soil_sensor_readings";

  if (http.begin(client, endpoint)) {
    http.setTimeout(7000);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("apikey", SUPABASE_ANON);
    http.addHeader("Authorization", String("Bearer ") + SUPABASE_ANON);
    http.addHeader("Prefer", "return=minimal");

    String farmerField = String(FARMER_ID).length() > 0
      ? String(",\"farmer_id\":\"") + FARMER_ID + "\""
      : "";

    String body = String("{") +
      "\"device_id\":\"" + DEVICE_ID + "\"" +
      farmerField +
      ",\"raw_adc\":" + String(rawAdc) +
      ",\"moisture_percent\":" + String(moisturePct) +
      ",\"is_dry_alert\":" + (isDryAlert ? "true" : "false") +
      "}";

    int code = http.POST(body);
    Serial.printf("[SUPABASE] HTTP %d | Moisture=%d%% | Raw=%d\n", code, moisturePct, rawAdc);

    if (code >= 200 && code < 300) {
      digitalWrite(PIN_STATUS_LED, HIGH);
      delay(120);
      digitalWrite(PIN_STATUS_LED, LOW);
    }
    http.end();
  }
}

void loop() {
  unsigned long now = millis();
  if (lastSendMs == 0 || now - lastSendMs >= SEND_INTERVAL_MS) {
    lastSendMs = now;

    int rawAdc = readAveragedMoistureRaw();
    int moisturePct = rawToMoisturePercent(rawAdc);
    bool dryAlert = moisturePct < DRY_THRESHOLD_PCT;
    int doVal = digitalRead(PIN_SENSOR_DO);

    Serial.printf("[SOIL] RAW_ADC=%d | Moisture=%d%% | DryAlert=%s | DO=%d\n",
                  rawAdc, moisturePct, dryAlert ? "YES" : "NO", doVal);

    pushToSupabase(rawAdc, moisturePct, dryAlert);
  }
  delay(200);
}
