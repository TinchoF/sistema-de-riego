#pragma once
#include <Arduino.h>
#include <ArduinoJson.h>
#include "config.h"

// Un slot de horario
struct ScheduleSlot {
  bool    enabled;
  uint8_t daysOfWeek;   // bitmask: bit0=Dom, bit1=Lun, ..., bit6=Sab
  uint8_t startHour;
  uint8_t startMinute;
  uint16_t durationMinutes;
};

#define MAX_SLOTS_PER_LINE 8

struct LineSchedule {
  ScheduleSlot slots[MAX_SLOTS_PER_LINE];
  uint8_t      count;
};

class ScheduleManager {
public:
  ScheduleManager();
  void begin();  // carga desde SPIFFS
  void loop(uint8_t currentDow, uint8_t currentHour, uint8_t currentMinute,
            std::function<void(uint8_t lineId, uint16_t minutes)> triggerCb);

  const LineSchedule& getLineSchedule(uint8_t lineId) const;
  bool setLineSchedule(uint8_t lineId, const LineSchedule& schedule);

  // Serialización JSON
  void  toJson(JsonDocument& doc) const;
  bool  fromJson(const JsonDocument& doc);
  bool  saveToSpiffs() const;
  bool  loadFromSpiffs();

private:
  LineSchedule _schedules[N_LINES];
  bool _slotFired[N_LINES][MAX_SLOTS_PER_LINE]; // evitar doble disparo en el mismo minuto
  uint8_t _lastMinute;
};
