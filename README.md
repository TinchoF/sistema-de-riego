# 💧 Sistema de Riego Inteligente

App Android + Firmware ESP32 para control automático de electroválvulas de riego.

## Estructura

```
sistema-de-riego/
├── firmware/   # Código ESP32 (PlatformIO + Arduino)
└── app/        # App Android (React Native + Expo)
```

## Hardware

- **ESP32** (cualquier variante con WiFi + BLE)
- **Módulo de 3 relés** conectado a:
  - Relé 1 → GPIO 25
  - Relé 2 → GPIO 26
  - Relé 3 → GPIO 27
- 3 electroválvulas de agua 12V/24V

## Funcionalidades

- 🔵 Configuración WiFi desde la app via Bluetooth (BLE)
- 💧 Control manual ON/OFF de cada línea
- ⏱ Temporizador por línea (1–120 minutos)
- 📅 Horarios automáticos diarios (múltiples por línea)
- 🔒 Solo una línea activa a la vez (seguridad)
- 📡 Actualización en tiempo real (WebSocket)

## Setup

Ver `/firmware/README.md` y `/app/README.md`.
