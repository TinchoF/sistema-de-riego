#pragma once
#include <Arduino.h>
#include "config.h"

// Estado de una línea de riego
struct LineState {
  bool    active;
  uint32_t timerEndMs;   // 0 = sin timer, >0 = timestamp millis() de fin
  char    name[32];
};

class IrrigationController {
public:
  IrrigationController();
  void begin();
  void loop();   // llamar en loop() principal para manejar timers

  // Control
  bool turnOn(uint8_t lineId);                        // enciende (apaga las demás)
  bool turnOff(uint8_t lineId);                       // apaga una línea
  bool turnOnTimer(uint8_t lineId, uint32_t minutes); // enciende con timer
  void turnOffAll();

  // Estado
  const LineState& getLine(uint8_t lineId) const;
  int8_t activeLineId() const;   // -1 si ninguna activa
  bool   isAnyActive()  const;

  // Nombre de línea
  void setLineName(uint8_t lineId, const char* name);

  // Callback para notificar cambios de estado (para WebSocket)
  void setOnChangeCallback(std::function<void()> cb);

private:
  LineState  _lines[N_LINES];
  int8_t     _activeLine;
  std::function<void()> _onChangeCb;

  void _applyRelay(uint8_t lineId, bool on);
  void _notifyChange();
};
