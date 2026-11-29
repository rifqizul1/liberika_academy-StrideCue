#include "wrist_link.h"
#include "protocol.h"
#include "radio.h"

#include <Arduino.h>
#include <string.h>

namespace {
bool g_active = false;
uint16_t g_cueId = 0;
int g_bpm = CUE_DEFAULT_BPM;
int g_pulseMs = clampPulse(CUE_DEFAULT_PULSE_MS, CUE_DEFAULT_BPM);
uint32_t g_startMs = 0;
uint32_t g_lastSentMs = 0;
bool g_dirty = true;  // kirim segera pada update() berikutnya
bool g_linkUp = false;

// Ditulis oleh callback radio (task Wi-Fi), dibaca di loop().
portMUX_TYPE g_mux = portMUX_INITIALIZER_UNLOCKED;
WristStatusMsg g_status = {};
uint32_t g_statusMs = 0;
bool g_hasStatus = false;

void onPacket(const uint8_t *data, int len) {
  if (len != (int)sizeof(WristStatusMsg)) return;
  WristStatusMsg msg;
  memcpy(&msg, data, sizeof(msg));
  if (msg.hdr.type != MSG_WRIST_STATUS) return;
  portENTER_CRITICAL(&g_mux);
  g_status = msg;
  g_statusMs = millis();
  g_hasStatus = true;
  portEXIT_CRITICAL(&g_mux);
}

void sendState() {
  CueStateMsg msg;
  msg.hdr = makeHeader(MSG_CUE_STATE);
  msg.active = g_active;
  msg.cueId = g_cueId;
  msg.bpm = g_bpm;
  msg.pulseMs = g_pulseMs;
  radio::send(&msg, sizeof(msg));
}

void snapshot(WristStatusMsg &msg, uint32_t &rxMs, bool &has) {
  portENTER_CRITICAL(&g_mux);
  msg = g_status;
  rxMs = g_statusMs;
  has = g_hasStatus;
  portEXIT_CRITICAL(&g_mux);
}
}  // namespace

namespace wrist_link {

bool begin() { return radio::begin(onPacket); }

void update(uint32_t nowMs) {
  radio::update();

  if (g_active && nowMs - g_startMs >= CUE_MAX_DURATION_MS) {
    g_active = false;
    g_dirty = true;
    Serial.println("# cue_auto_stop");
  }

  if (g_dirty || nowMs - g_lastSentMs >= LINK_HEARTBEAT_MS) {
    sendState();
    g_lastSentMs = nowMs;
    g_dirty = false;
  }

  WristStatusMsg st;
  uint32_t rxMs;
  bool has;
  snapshot(st, rxMs, has);
  bool up = has && (millis() - rxMs) < LINK_TIMEOUT_MS;
  if (up != g_linkUp) {
    g_linkUp = up;
    Serial.println(up ? "# link_up" : "# link_lost");
  }
}

void start(uint32_t nowMs) {
  g_active = true;
  g_cueId++;
  g_startMs = nowMs;
  g_dirty = true;
}

void stop() {
  g_active = false;
  g_dirty = true;
}

void setBpm(int bpm) {
  g_bpm = clampBpm(bpm);
  g_pulseMs = clampPulse(g_pulseMs, g_bpm);
  g_dirty = true;
}

void setPulseMs(int pulseMs) {
  g_pulseMs = clampPulse(pulseMs, g_bpm);
  g_dirty = true;
}

bool active() { return g_active; }

bool motorOn() {
  WristStatusMsg st;
  uint32_t rxMs;
  bool has;
  snapshot(st, rxMs, has);
  return g_linkUp && has && st.motor && st.cueId == g_cueId;
}

bool linkUp() { return g_linkUp; }

int16_t gsr() {
  WristStatusMsg st;
  uint32_t rxMs;
  bool has;
  snapshot(st, rxMs, has);
  return (g_linkUp && has) ? (int16_t)st.gsr : -1;
}
int bpm() { return g_bpm; }
int pulseMs() { return g_pulseMs; }

}  // namespace wrist_link
