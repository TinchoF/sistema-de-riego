#include "WebServerHandler.h"

WebServerHandler::WebServerHandler(IrrigationController& ctrl, ScheduleManager& sched)
  : _server(80), _ws("/ws"), _ctrl(ctrl), _sched(sched) {}

void WebServerHandler::begin() {
  _setupWebSocket();
  _setupRoutes();
  _server.begin();
  Serial.println("[WebServer] Servidor HTTP iniciado en puerto 80");
}

// ─── WebSocket ─────────────────────────────────────────────────────────────

void WebServerHandler::_setupWebSocket() {
  _ws.onEvent([this](AsyncWebSocket* s, AsyncWebSocketClient* c,
                     AwsEventType t, void* a, uint8_t* d, size_t l) {
    _handleWsEvent(s, c, t, a, d, l);
  });
  _server.addHandler(&_ws);
}

void WebServerHandler::_handleWsEvent(AsyncWebSocket*, AsyncWebSocketClient* client,
                                       AwsEventType type, void*, uint8_t*, size_t) {
  if (type == WS_EVT_CONNECT) {
    Serial.printf("[WS] Cliente conectado: %u\n", client->id());
    // Enviar estado actual al nuevo cliente
    client->text(_buildStatusJson());
  } else if (type == WS_EVT_DISCONNECT) {
    Serial.printf("[WS] Cliente desconectado: %u\n", client->id());
  }
}

void WebServerHandler::broadcastStatus() {
  _ws.textAll(_buildStatusJson());
}

// ─── Rutas REST ────────────────────────────────────────────────────────────

void WebServerHandler::_setupRoutes() {
  // ── GET /api/status ──
  _server.on("/api/status", HTTP_GET, [this](AsyncWebServerRequest* req) {
    auto* res = req->beginResponse(200, "application/json", _buildStatusJson());
    _addCorsHeaders(res);
    req->send(res);
  });

  // ── GET /api/config ──
  _server.on("/api/config", HTTP_GET, [](AsyncWebServerRequest* req) {
    JsonDocument doc;
    doc["nLines"]  = N_LINES;
    doc["version"] = "1.0.0";
    String out;
    serializeJson(doc, out);
    req->send(200, "application/json", out);
  });

  // ── POST /api/line/{id}/on ──
  _server.on("^\\/api\\/line\\/([0-9]+)\\/on$", HTTP_POST,
    [this](AsyncWebServerRequest* req) {
      int id = req->pathArg(0).toInt();
      bool ok = _ctrl.turnOn(id);
      broadcastStatus();
      req->send(ok ? 200 : 400, "application/json",
                ok ? "{\"ok\":true}" : "{\"ok\":false,\"error\":\"invalid line\"}");
    });

  // ── POST /api/line/{id}/off ──
  _server.on("^\\/api\\/line\\/([0-9]+)\\/off$", HTTP_POST,
    [this](AsyncWebServerRequest* req) {
      int id = req->pathArg(0).toInt();
      bool ok = _ctrl.turnOff(id);
      broadcastStatus();
      req->send(ok ? 200 : 400, "application/json",
                ok ? "{\"ok\":true}" : "{\"ok\":false,\"error\":\"invalid line\"}");
    });

  // ── POST /api/line/{id}/timer ──
  _server.on("^\\/api\\/line\\/([0-9]+)\\/timer$", HTTP_POST,
    [this](AsyncWebServerRequest* req) {
      // Body se maneja en el handler de body
    },
    nullptr,
    [this](AsyncWebServerRequest* req, uint8_t* data, size_t len, size_t, size_t) {
      int id = req->pathArg(0).toInt();
      JsonDocument doc;
      if (deserializeJson(doc, data, len)) {
        req->send(400, "application/json", "{\"ok\":false,\"error\":\"invalid json\"}");
        return;
      }
      uint32_t minutes = doc["minutes"] | 0;
      bool ok = _ctrl.turnOnTimer(id, minutes);
      broadcastStatus();
      req->send(ok ? 200 : 400, "application/json",
                ok ? "{\"ok\":true}" : "{\"ok\":false,\"error\":\"invalid params\"}");
    });

  // ── GET /api/schedule ──
  _server.on("/api/schedule", HTTP_GET, [this](AsyncWebServerRequest* req) {
    auto* res = req->beginResponse(200, "application/json", _buildScheduleJson());
    _addCorsHeaders(res);
    req->send(res);
  });

  // ── POST /api/schedule ──
  _server.on("/api/schedule", HTTP_POST,
    [](AsyncWebServerRequest*) {},
    nullptr,
    [this](AsyncWebServerRequest* req, uint8_t* data, size_t len, size_t, size_t) {
      JsonDocument doc;
      if (deserializeJson(doc, data, len)) {
        req->send(400, "application/json", "{\"ok\":false,\"error\":\"invalid json\"}");
        return;
      }
      bool ok = _sched.fromJson(doc) && _sched.saveToSpiffs();
      req->send(ok ? 200 : 500, "application/json",
                ok ? "{\"ok\":true}" : "{\"ok\":false,\"error\":\"save failed\"}");
    });

  // ── POST /api/line/{id}/name ──
  _server.on("^\\/api\\/line\\/([0-9]+)\\/name$", HTTP_POST,
    [](AsyncWebServerRequest*) {},
    nullptr,
    [this](AsyncWebServerRequest* req, uint8_t* data, size_t len, size_t, size_t) {
      int id = req->pathArg(0).toInt();
      JsonDocument doc;
      if (deserializeJson(doc, data, len) || !doc["name"].is<const char*>()) {
        req->send(400, "application/json", "{\"ok\":false}");
        return;
      }
      _ctrl.setLineName(id, doc["name"].as<const char*>());
      broadcastStatus();
      req->send(200, "application/json", "{\"ok\":true}");
    });

  // Manejo de CORS preflight
  _server.onNotFound([](AsyncWebServerRequest* req) {
    if (req->method() == HTTP_OPTIONS) {
      auto* res = req->beginResponse(204);
      res->addHeader("Access-Control-Allow-Origin", "*");
      res->addHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
      res->addHeader("Access-Control-Allow-Headers", "Content-Type");
      req->send(res);
    } else {
      req->send(404, "application/json", "{\"error\":\"not found\"}");
    }
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────

String WebServerHandler::_buildStatusJson() const {
  JsonDocument doc;
  doc["activeLine"] = _ctrl.activeLineId();
  doc["timestamp"]  = millis();

  JsonArray arr = doc["lines"].to<JsonArray>();
  for (uint8_t i = 0; i < N_LINES; i++) {
    const LineState& ls = _ctrl.getLine(i);
    JsonObject obj = arr.add<JsonObject>();
    obj["id"]     = i;
    obj["name"]   = ls.name;
    obj["active"] = ls.active;

    // Segundos restantes del timer
    if (ls.active && ls.timerEndMs > 0) {
      int32_t rem = (int32_t)(ls.timerEndMs - millis()) / 1000;
      obj["remainingSeconds"] = max(0, (int)rem);
    } else {
      obj["remainingSeconds"] = 0;
    }
  }

  String out;
  serializeJson(doc, out);
  return out;
}

String WebServerHandler::_buildScheduleJson() const {
  JsonDocument doc;
  _sched.toJson(doc);
  String out;
  serializeJson(doc, out);
  return out;
}

void WebServerHandler::_addCorsHeaders(AsyncWebServerResponse* res) {
  res->addHeader("Access-Control-Allow-Origin", "*");
}
