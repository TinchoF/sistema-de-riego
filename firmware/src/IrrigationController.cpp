#include "IrrigationController.h"

IrrigationController::IrrigationController() : _activeLine(-1), _onChangeCb(nullptr) {
  for (uint8_t i = 0; i < N_LINES; i++) {
    _lines[i].active     = false;
    _lines[i].timerEndMs = 0;
    snprintf(_lines[i].name, sizeof(_lines[i].name), "Línea %d", i + 1);
  }
}

void IrrigationController::begin() {
  for (uint8_t i = 0; i < N_LINES; i++) {
    pinMode(RELAY_PINS[i], OUTPUT);
    _applyRelay(i, false);  // todo apagado al arrancar
  }
  Serial.println("[Irrigation] Controlador iniciado. Líneas: " + String(N_LINES));
}

void IrrigationController::loop() {
  if (_activeLine < 0) return;

  const LineState& line = _lines[_activeLine];
  if (line.timerEndMs > 0 && millis() >= line.timerEndMs) {
    Serial.printf("[Irrigation] Timer vencido en línea %d\n", _activeLine);
    turnOff(_activeLine);
  }
}

bool IrrigationController::turnOn(uint8_t lineId) {
  if (lineId >= N_LINES) return false;

  // Apagar cualquier línea activa antes de encender
  if (_activeLine >= 0 && _activeLine != (int8_t)lineId) {
    Serial.printf("[Irrigation] Apagando línea %d para encender %d\n", _activeLine, lineId);
    _lines[_activeLine].active     = false;
    _lines[_activeLine].timerEndMs = 0;
    _applyRelay(_activeLine, false);
  }

  _lines[lineId].active     = true;
  _lines[lineId].timerEndMs = 0;
  _activeLine = lineId;
  _applyRelay(lineId, true);

  Serial.printf("[Irrigation] Línea %d encendida (manual)\n", lineId);
  _notifyChange();
  return true;
}

bool IrrigationController::turnOff(uint8_t lineId) {
  if (lineId >= N_LINES) return false;

  _lines[lineId].active     = false;
  _lines[lineId].timerEndMs = 0;
  _applyRelay(lineId, false);

  if (_activeLine == (int8_t)lineId) {
    _activeLine = -1;
  }

  Serial.printf("[Irrigation] Línea %d apagada\n", lineId);
  _notifyChange();
  return true;
}

bool IrrigationController::turnOnTimer(uint8_t lineId, uint32_t minutes) {
  if (lineId >= N_LINES || minutes == 0) return false;

  turnOn(lineId);  // usa la lógica de exclusión mutua
  _lines[lineId].timerEndMs = millis() + (minutes * 60UL * 1000UL);

  Serial.printf("[Irrigation] Línea %d encendida por %d minutos\n", lineId, minutes);
  _notifyChange();
  return true;
}

void IrrigationController::turnOffAll() {
  for (uint8_t i = 0; i < N_LINES; i++) {
    _lines[i].active     = false;
    _lines[i].timerEndMs = 0;
    _applyRelay(i, false);
  }
  _activeLine = -1;
  _notifyChange();
}

const LineState& IrrigationController::getLine(uint8_t lineId) const {
  return _lines[lineId];
}

int8_t IrrigationController::activeLineId() const {
  return _activeLine;
}

bool IrrigationController::isAnyActive() const {
  return _activeLine >= 0;
}

void IrrigationController::setLineName(uint8_t lineId, const char* name) {
  if (lineId >= N_LINES) return;
  strncpy(_lines[lineId].name, name, sizeof(_lines[lineId].name) - 1);
  _lines[lineId].name[sizeof(_lines[lineId].name) - 1] = '\0';
}

void IrrigationController::setOnChangeCallback(std::function<void()> cb) {
  _onChangeCb = cb;
}

void IrrigationController::_applyRelay(uint8_t lineId, bool on) {
#if RELAY_ACTIVE_LOW
  digitalWrite(RELAY_PINS[lineId], on ? LOW : HIGH);
#else
  digitalWrite(RELAY_PINS[lineId], on ? HIGH : LOW);
#endif
}

void IrrigationController::_notifyChange() {
  if (_onChangeCb) _onChangeCb();
}
