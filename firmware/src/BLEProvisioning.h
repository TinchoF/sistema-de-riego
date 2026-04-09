#pragma once
#include <Arduino.h>
#include <NimBLEDevice.h>
#include <ArduinoJson.h>
#include <functional>

// UUIDs del servicio BLE de provisioning
#define BLE_SERVICE_UUID        "12345678-1234-1234-1234-123456789abc"
#define BLE_SSID_CHAR_UUID      "12345678-1234-1234-1234-123456789ab1"  // App escribe SSID
#define BLE_PASS_CHAR_UUID      "12345678-1234-1234-1234-123456789ab2"  // App escribe password
#define BLE_CMD_CHAR_UUID       "12345678-1234-1234-1234-123456789ab3"  // App escribe "connect"
#define BLE_STATUS_CHAR_UUID    "12345678-1234-1234-1234-123456789ab4"  // ESP32 notifica IP o error

class BLEProvisioning {
public:
  BLEProvisioning();

  // Inicia el modo BLE advertising
  void begin(const char* deviceName);

  // Llamar en loop() — verifica si llegaron credenciales
  void loop();

  bool isProvisioningDone() const;
  bool hasCredentials() const;
  String getSSID() const;
  String getPassword() const;

  // Notifica resultado al cliente BLE
  void notifySuccess(const String& ip);
  void notifyError(const String& msg);

  // Callback cuando llegan credenciales completas
  void setOnCredentialsCallback(std::function<void(const String& ssid, const String& pass)> cb);

private:
  NimBLEServer*          _server   = nullptr;
  NimBLECharacteristic*  _ssidChar = nullptr;
  NimBLECharacteristic*  _passChar = nullptr;
  NimBLECharacteristic*  _cmdChar  = nullptr;
  NimBLECharacteristic*  _statusChar = nullptr;

  String _ssid;
  String _password;
  bool   _provDone      = false;
  bool   _hasCredentials = false;

  std::function<void(const String&, const String&)> _onCredsCb;

  class ServerCallbacks : public NimBLEServerCallbacks {
    void onConnect(NimBLEServer*) override;
    void onDisconnect(NimBLEServer*) override;
  };

  class CmdCallbacks : public NimBLECharacteristicCallbacks {
  public:
    BLEProvisioning* prov;
    void onWrite(NimBLECharacteristic* c) override;
  };

  ServerCallbacks _serverCb;
  CmdCallbacks    _cmdCb;
};
