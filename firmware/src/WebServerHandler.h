#pragma once
#include <ESPAsyncWebServer.h>
#include <ArduinoJson.h>
#include "IrrigationController.h"
#include "ScheduleManager.h"

class WebServerHandler {
public:
  WebServerHandler(IrrigationController& ctrl, ScheduleManager& sched);
  void begin();
  void broadcastStatus();   // envía estado actual a todos los clientes WS

private:
  AsyncWebServer  _server;
  AsyncWebSocket  _ws;
  IrrigationController& _ctrl;
  ScheduleManager&      _sched;

  void _setupRoutes();
  void _setupWebSocket();
  void _handleWsEvent(AsyncWebSocket* server, AsyncWebSocketClient* client,
                      AwsEventType type, void* arg, uint8_t* data, size_t len);

  String _buildStatusJson() const;
  String _buildScheduleJson() const;

  // CORS helper
  void _addCorsHeaders(AsyncWebServerResponse* response);
};
