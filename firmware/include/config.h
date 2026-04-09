#pragma once

// ─────────────────────────────────────────────
//  CONFIGURACIÓN PRINCIPAL — Sistema de Riego
// ─────────────────────────────────────────────

// Cantidad de líneas de riego (relés)
#define N_LINES 3

// Pines GPIO de cada relé (uno por línea)
// Línea 0 → GPIO 25, Línea 1 → GPIO 26, Línea 2 → GPIO 27
const int RELAY_PINS[N_LINES] = {25, 26, 27};

// Tipo de relé:
//   true  = activo en LOW  (módulos de relé Arduino más comunes, placa azul/negro)
//   false = activo en HIGH (relés estado sólido, algunos módulos industriales)
#define RELAY_ACTIVE_LOW true

// Nombre del dispositivo en BLE y en red
#define DEVICE_NAME "Riego"

// Pin del botón de reset/provisioning (botón BOOT del ESP32)
#define PROVISION_BTN_PIN 0

// Tiempo presionado para activar modo provisioning (ms)
#define PROVISION_BTN_HOLD_MS 3000

// Archivo de configuración WiFi en SPIFFS
#define WIFI_CONFIG_FILE "/wifi.json"

// Archivo de horarios en SPIFFS
#define SCHEDULE_FILE "/schedule.json"

// Timeout de conexión WiFi (ms)
#define WIFI_CONNECT_TIMEOUT_MS 15000

// Puerto del WebSocket
#define WS_PORT 80
