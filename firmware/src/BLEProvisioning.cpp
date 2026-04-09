#include "BLEProvisioning.h"

BLEProvisioning::BLEProvisioning() {
  _cmdCb.prov = this;
}

void BLEProvisioning::begin(const char* deviceName) {
  NimBLEDevice::init(deviceName);
  NimBLEDevice::setMTU(256);

  _server = NimBLEDevice::createServer();
  _server->setCallbacks(&_serverCb);

  NimBLEService* svc = _server->createService(BLE_SERVICE_UUID);

  // Característica SSID (escritura desde app)
  _ssidChar = svc->createCharacteristic(BLE_SSID_CHAR_UUID,
    NIMBLE_PROPERTY::WRITE | NIMBLE_PROPERTY::READ);

  // Característica Password (escritura desde app)
  _passChar = svc->createCharacteristic(BLE_PASS_CHAR_UUID,
    NIMBLE_PROPERTY::WRITE);

  // Característica Comando (escritura "connect" para iniciar conexión)
  _cmdChar = svc->createCharacteristic(BLE_CMD_CHAR_UUID,
    NIMBLE_PROPERTY::WRITE);
  _cmdChar->setCallbacks(&_cmdCb);

  // Característica Status (notificación del ESP32 → app)
  _statusChar = svc->createCharacteristic(BLE_STATUS_CHAR_UUID,
    NIMBLE_PROPERTY::NOTIFY | NIMBLE_PROPERTY::READ);

  svc->start();

  NimBLEAdvertising* adv = NimBLEDevice::getAdvertising();
  adv->addServiceUUID(BLE_SERVICE_UUID);
  adv->setScanResponse(true);
  adv->start();

  Serial.printf("[BLE] Advertising como '%s'\n", deviceName);
}

void BLEProvisioning::loop() {
  // El trabajo pesado se hace en los callbacks
}

bool BLEProvisioning::isProvisioningDone() const { return _provDone; }
bool BLEProvisioning::hasCredentials()      const { return _hasCredentials; }
String BLEProvisioning::getSSID()           const { return _ssid; }
String BLEProvisioning::getPassword()       const { return _password; }

void BLEProvisioning::notifySuccess(const String& ip) {
  _provDone = true;
  JsonDocument doc;
  doc["status"] = "ok";
  doc["ip"]     = ip;
  String msg;
  serializeJson(doc, msg);
  _statusChar->setValue(msg.c_str());
  _statusChar->notify();
  Serial.printf("[BLE] Provisioning exitoso, IP: %s\n", ip.c_str());
}

void BLEProvisioning::notifyError(const String& errMsg) {
  JsonDocument doc;
  doc["status"] = "error";
  doc["msg"]    = errMsg;
  String msg;
  serializeJson(doc, msg);
  _statusChar->setValue(msg.c_str());
  _statusChar->notify();
  Serial.printf("[BLE] Error de provisioning: %s\n", errMsg.c_str());
}

void BLEProvisioning::setOnCredentialsCallback(
    std::function<void(const String&, const String&)> cb) {
  _onCredsCb = cb;
}

// ─── Callbacks ──────────────────────────────────────────────────────────────

void BLEProvisioning::ServerCallbacks::onConnect(NimBLEServer*) {
  Serial.println("[BLE] App conectada");
}

void BLEProvisioning::ServerCallbacks::onDisconnect(NimBLEServer* s) {
  Serial.println("[BLE] App desconectada — reiniciando advertising");
  NimBLEDevice::getAdvertising()->start();
}

void BLEProvisioning::CmdCallbacks::onWrite(NimBLECharacteristic* c) {
  String cmd = c->getValue().c_str();
  Serial.printf("[BLE] Comando recibido: %s\n", cmd.c_str());

  if (cmd == "connect") {
    prov->_ssid     = prov->_ssidChar->getValue().c_str();
    prov->_password = prov->_passChar->getValue().c_str();

    if (prov->_ssid.isEmpty()) {
      prov->notifyError("ssid_empty");
      return;
    }

    prov->_hasCredentials = true;
    Serial.printf("[BLE] Credenciales recibidas: SSID=%s\n", prov->_ssid.c_str());

    if (prov->_onCredsCb) {
      prov->_onCredsCb(prov->_ssid, prov->_password);
    }
  }
}
