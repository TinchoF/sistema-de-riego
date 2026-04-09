#include "ScheduleManager.h"
#include <SPIFFS.h>

ScheduleManager::ScheduleManager() : _lastMinute(255) {
  for (uint8_t i = 0; i < N_LINES; i++) {
    _schedules[i].count = 0;
    for (uint8_t j = 0; j < MAX_SLOTS_PER_LINE; j++) {
      _schedules[i].slots[j] = {false, 0, 0, 0, 0};
      _slotFired[i][j] = false;
    }
  }
}

void ScheduleManager::begin() {
  if (!loadFromSpiffs()) {
    Serial.println("[Schedule] Sin horarios guardados, usando defaults vacíos");
  }
}

void ScheduleManager::loop(uint8_t currentDow, uint8_t currentHour, uint8_t currentMinute,
                            std::function<void(uint8_t, uint16_t)> triggerCb) {
  // Resetear flags al cambiar de minuto
  if (currentMinute != _lastMinute) {
    for (uint8_t i = 0; i < N_LINES; i++)
      for (uint8_t j = 0; j < MAX_SLOTS_PER_LINE; j++)
        _slotFired[i][j] = false;
    _lastMinute = currentMinute;
  }

  uint8_t dayBit = (1 << currentDow);

  for (uint8_t i = 0; i < N_LINES; i++) {
    for (uint8_t j = 0; j < _schedules[i].count; j++) {
      const ScheduleSlot& slot = _schedules[i].slots[j];
      if (!slot.enabled) continue;
      if (!(slot.daysOfWeek & dayBit)) continue;
      if (slot.startHour != currentHour || slot.startMinute != currentMinute) continue;
      if (_slotFired[i][j]) continue;

      _slotFired[i][j] = true;
      Serial.printf("[Schedule] Disparando línea %d por %d min\n", i, slot.durationMinutes);
      triggerCb(i, slot.durationMinutes);
    }
  }
}

const LineSchedule& ScheduleManager::getLineSchedule(uint8_t lineId) const {
  return _schedules[lineId];
}

bool ScheduleManager::setLineSchedule(uint8_t lineId, const LineSchedule& schedule) {
  if (lineId >= N_LINES) return false;
  _schedules[lineId] = schedule;
  return saveToSpiffs();
}

void ScheduleManager::toJson(JsonDocument& doc) const {
  JsonArray linesArr = doc["lines"].to<JsonArray>();
  for (uint8_t i = 0; i < N_LINES; i++) {
    JsonArray slotsArr = linesArr.add<JsonArray>();
    for (uint8_t j = 0; j < _schedules[i].count; j++) {
      const ScheduleSlot& s = _schedules[i].slots[j];
      JsonObject obj = slotsArr.add<JsonObject>();
      obj["enabled"]  = s.enabled;
      obj["days"]     = s.daysOfWeek;
      obj["hour"]     = s.startHour;
      obj["minute"]   = s.startMinute;
      obj["duration"] = s.durationMinutes;
    }
  }
}

bool ScheduleManager::fromJson(const JsonDocument& doc) {
  if (!doc["lines"].is<JsonArray>()) return false;
  JsonArrayConst linesArr = doc["lines"].as<JsonArrayConst>();

  for (uint8_t i = 0; i < N_LINES && i < linesArr.size(); i++) {
    JsonArrayConst slotsArr = linesArr[i].as<JsonArrayConst>();
    _schedules[i].count = min((uint8_t)slotsArr.size(), (uint8_t)MAX_SLOTS_PER_LINE);
    for (uint8_t j = 0; j < _schedules[i].count; j++) {
      JsonObjectConst obj   = slotsArr[j].as<JsonObjectConst>();
      _schedules[i].slots[j] = {
        obj["enabled"] | false,
        (uint8_t)(obj["days"]     | 0),
        (uint8_t)(obj["hour"]     | 0),
        (uint8_t)(obj["minute"]   | 0),
        (uint16_t)(obj["duration"] | 0)
      };
    }
  }
  return true;
}

bool ScheduleManager::saveToSpiffs() const {
  JsonDocument doc;
  toJson(doc);
  File f = SPIFFS.open(SCHEDULE_FILE, FILE_WRITE);
  if (!f) { Serial.println("[Schedule] Error abriendo archivo para escribir"); return false; }
  serializeJson(doc, f);
  f.close();
  Serial.println("[Schedule] Horarios guardados en SPIFFS");
  return true;
}

bool ScheduleManager::loadFromSpiffs() {
  if (!SPIFFS.exists(SCHEDULE_FILE)) return false;
  File f = SPIFFS.open(SCHEDULE_FILE, FILE_READ);
  if (!f) return false;
  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, f);
  f.close();
  if (err) { Serial.printf("[Schedule] Error JSON: %s\n", err.c_str()); return false; }
  return fromJson(doc);
}
