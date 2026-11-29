// StrideCue WRISTBAND — menerima status cue dari anklet via ESP-NOW,
// memutar getaran ritmis, membaca GSR, dan melaporkan status motor + GSR.
// Failsafe: jika tidak ada paket dari anklet selama LINK_TIMEOUT_MS, motor berhenti.

#include <Arduino.h>
#include <string.h>

#include "config.h"
#include "protocol.h"
#include "radio.h"
#include "haptics.h"

namespace {
// Ditulis oleh callback radio (task Wi-Fi), dibaca di loop().
portMUX_TYPE g_mux = portMUX_INITIALIZER_UNLOCKED;
CueStateMsg g_cmd = {};
uint32_t g_cmdMs = 0;
bool g_hasCmd = false;
bool g_newCmd = false;

uint16_t g_playingId = 0;
bool g_lastMotor = false;
bool g_linkUp = false;
uint32_t g_lastStatusMs = 0;

uint16_t readGsr() {
  uint32_t sum = 0;
  for (int i = 0; i < GSR_OVERSAMPLE; i++) sum += analogRead(GSR_PIN);
  return sum / GSR_OVERSAMPLE;
}

void onPacket(const uint8_t *data, int len) {
  if (len != (int)sizeof(CueStateMsg)) return;
  CueStateMsg msg;
  memcpy(&msg, data, sizeof(msg));
  if (msg.hdr.type != MSG_CUE_STATE) return;
  portENTER_CRITICAL(&g_mux);
  g_cmd = msg;
  g_cmdMs = millis();
  g_hasCmd = true;
  g_newCmd = true;
  portEXIT_CRITICAL(&g_mux);
}

void sendStatus() {
  WristStatusMsg msg;
  msg.hdr = makeHeader(MSG_WRIST_STATUS);
  msg.active = haptics::active();
  msg.motor = haptics::motorOn();
  msg.cueId = g_playingId;
  msg.gsr = readGsr();
  radio::send(&msg, sizeof(msg));
}

void applyCommand(const CueStateMsg &cmd, uint32_t nowMs) {
  if (!cmd.active) {
    if (haptics::active()) {
      haptics::stop();
      Serial.println("# cue_stop");
    }
  } else if (!haptics::active() || cmd.cueId != g_playingId) {
    g_playingId = cmd.cueId;
    haptics::start(nowMs, cmd.bpm, cmd.pulseMs);
    Serial.printf("# cue_start id=%u bpm=%u pulse_ms=%u\n", cmd.cueId, cmd.bpm, cmd.pulseMs);
  } else {
    haptics::setParams(cmd.bpm, cmd.pulseMs);
  }
}
}  // namespace

void setup() {
  haptics::begin();  // motor OFF secepat mungkin setelah boot
  pinMode(LINK_LED_PIN, OUTPUT);
  digitalWrite(LINK_LED_PIN, LOW);
  analogReadResolution(12);
  analogSetPinAttenuation(GSR_PIN, ADC_11db);

  Serial.begin(SERIAL_BAUD);
  delay(200);
  Serial.println("# StrideCue wristband");
  if (!radio::begin(onPacket)) {
    Serial.println("# ERROR ESP-NOW gagal diinisialisasi");
  }
}

void loop() {
  radio::update();
  uint32_t now = millis();

  CueStateMsg cmd;
  uint32_t cmdMs;
  bool has, isNew;
  portENTER_CRITICAL(&g_mux);
  cmd = g_cmd;
  cmdMs = g_cmdMs;
  has = g_hasCmd;
  isNew = g_newCmd;
  g_newCmd = false;
  portEXIT_CRITICAL(&g_mux);

  bool up = has && (millis() - cmdMs) < LINK_TIMEOUT_MS;
  if (up != g_linkUp) {
    g_linkUp = up;
    digitalWrite(LINK_LED_PIN, up ? HIGH : LOW);
    Serial.println(up ? "# link_up" : "# link_lost");
  }

  if (!up) {
    if (haptics::active()) {
      haptics::stop();
      Serial.println("# cue_failsafe_stop");
    }
  } else if (isNew) {
    applyCommand(cmd, now);
  }

  haptics::update(now);

  // Status periodik (membawa GSR) + segera saat motor berubah.
  bool motor = haptics::motorOn();
  if (motor != g_lastMotor || now - g_lastStatusMs >= WRIST_STATUS_MS) {
    g_lastMotor = motor;
    g_lastStatusMs = now;
    sendStatus();
  }
}
