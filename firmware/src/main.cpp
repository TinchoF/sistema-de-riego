/**
 * Sistema de Riego Inteligente — Firmware ESP32
 * Controla N electroválvulas de riego via relés.
 *
 * GPIO de relés: configurados en include/config.h
 *   - Línea 0 → GPIO 25
 *   - Línea 1 → GPIO 26
 *   - Línea 2 → GPIO 27
 */

#include <Arduino.h>
#include <WiFi.h>
#include <SPIFFS.h>
#include <ArduinoJson.h>
#include <time.h>

#include "config.h"
#include "IrrigationController.h"
#include "ScheduleManager.h"
#include "WebServerHandler.h"
#include "BLEProvisioning.h"

// ─── Instancias globales ───────────────────────────────────────────────────
IrrigationController irrigation;
ScheduleManager      scheduleManager;
WebServerHandler*    webServer = nullptr;
BLEProvisioning      bleProvisioning;

// ─── Estado del sistema ────────────────────────────────────────────────────
enum class SystemState {
  BOOTING,
  BLE_PROVISIONING,
  CONNECTING_WIFI,
  RUNNING
};
SystemState state = SystemState::BOOTING;

// ─── Persistencia WiFi ─────────────────────────────────────────────────────
bool saveWifiCredentials(const String& ssid, const String& pass) {
  JsonDocument doc;
  doc["ssid"] = ssid;
  doc["pass"] = pass;
  File f = SPIFFS.open(WIFI_CONFIG_FILE, FILE_WRITE);
  if (!f) return false;
  serializeJson(doc, f);
  f.close();
  return true;
}

bool loadWifiCredentials(String& ssid, String& pass) {
  if (!SPIFFS.exists(WIFI_CONFIG_FILE)) return false;
  File f = SPIFFS.open(WIFI_CONFIG_FILE, FILE_READ);
  if (!f) return false;
  JsonDocument doc;
  auto err = deserializeJson(doc, f);
  f.close();
  if (err) return false;
  ssid = doc["ssid"] | "";
  pass = doc["pass"] | "";
  return ssid.length() > 0;
}

// ─── Conexión WiFi ─────────────────────────────────────────────────────────
bool connectWifi(const String& ssid, const String& pass) {
  Serial.printf("[WiFi] Conectando a: %s\n", ssid.c_str());
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid.c_str(), pass.c_str());

  uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED) {
    if (millis() - start > WIFI_CONNECT_TIMEOUT_MS) {
      Serial.println("[WiFi] Timeout de conexión");
      return false;
    }
    delay(300);
    Serial.print(".");
  }
  Serial.printf("\n[WiFi] Conectado! IP: %s\n", WiFi.localIP().toString().c_str());
  return true;
}

// ─── Setup ─────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n============================");
  Serial.println("  💧 Sistema de Riego v1.0");
  Serial.println("============================");

  // SPIFFS
  if (!SPIFFS.begin(true)) {
    Serial.println("[SPIFFS] Error al montar. Formateando...");
    SPIFFS.format();
    SPIFFS.begin(true);
  }

  // Inicializar controlador de riego
  irrigation.begin();
  irrigation.setOnChangeCallback([]() {
    if (webServer) webServer->broadcastStatus();
  });

  // Cargar horarios guardados
  scheduleManager.begin();

  // Verificar si hay credenciales WiFi guardadas
  String ssid, pass;
  bool hasWifi = loadWifiCredentials(ssid, pass);

  // Verificar botón de reset (mantener BOOT presionado al encender)
  pinMode(PROVISION_BTN_PIN, INPUT_PULLUP);
  delay(100);
  bool forceProvision = (digitalRead(PROVISION_BTN_PIN) == LOW);

  if (forceProvision) {
    Serial.println("[Setup] Botón BOOT presionado → Modo provisioning forzado");
    SPIFFS.remove(WIFI_CONFIG_FILE);
    hasWifi = false;
  }

  if (hasWifi) {
    // Intentar conectar con credenciales guardadas
    state = SystemState::CONNECTING_WIFI;
    if (connectWifi(ssid, pass)) {
      // Sincronizar hora via NTP
      configTime(-3 * 3600, 0, "pool.ntp.org");
      Serial.println("[NTP] Sincronizando hora...");

      // Iniciar servidor web
      webServer = new WebServerHandler(irrigation, scheduleManager);
      webServer->begin();

      state = SystemState::RUNNING;
      Serial.println("[Setup] Sistema listo ✓");
    } else {
      Serial.println("[Setup] Falló WiFi → iniciando BLE provisioning");
      SPIFFS.remove(WIFI_CONFIG_FILE);
      hasWifi = false;
    }
  }

  if (!hasWifi) {
    // Modo BLE provisioning
    state = SystemState::BLE_PROVISIONING;

    // Nombre BLE: "Riego" (simple, sin tecnicismos)
    String bleName = String(DEVICE_NAME);
    bleProvisioning.begin(bleName.c_str());

    // Cuando lleguen credenciales desde la app...
    bleProvisioning.setOnCredentialsCallback([](const String& s, const String& p) {
      Serial.printf("[BLE] Intentando conectar a: %s\n", s.c_str());

      if (connectWifi(s, p)) {
        saveWifiCredentials(s, p);
        String ip = WiFi.localIP().toString();
        bleProvisioning.notifySuccess(ip);

        // Esperar un poco para que la notificación BLE llegue
        delay(1000);

        // Reiniciar para arrancar en modo normal
        Serial.println("[Setup] Reiniciando en modo WiFi...");
        ESP.restart();
      } else {
        bleProvisioning.notifyError("wifi_failed");
      }
    });

    Serial.println("[Setup] En modo BLE provisioning. Abrí la app para conectar.");
  }
}

// ─── Loop ──────────────────────────────────────────────────────────────────
void loop() {
  if (state == SystemState::RUNNING) {
    // Manejar timers de riego
    irrigation.loop();

    // Verificar horarios programados
    struct tm timeInfo;
    if (getLocalTime(&timeInfo)) {
      scheduleManager.loop(
        timeInfo.tm_wday,
        timeInfo.tm_hour,
        timeInfo.tm_min,
        [](uint8_t lineId, uint16_t minutes) {
          irrigation.turnOnTimer(lineId, minutes);
        }
      );
    }
  } else if (state == SystemState::BLE_PROVISIONING) {
    bleProvisioning.loop();
  }

  delay(100);
}
