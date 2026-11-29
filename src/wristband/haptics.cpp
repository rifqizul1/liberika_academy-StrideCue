#include "haptics.h"
#include "protocol.h"

#include <Arduino.h>

namespace {
int g_bpm = CUE_DEFAULT_BPM;
int g_pulseMs = CUE_DEFAULT_PULSE_MS;
bool g_active = false;
bool g_motor = false;
uint32_t g_startMs = 0;

void setMotor(bool on) {
  if (on != g_motor) {
    g_motor = on;
    digitalWrite(VIBRATION_PIN, on ? HIGH : LOW);
  }
}
}  // namespace

namespace haptics {

void begin() {
  pinMode(VIBRATION_PIN, OUTPUT);
  digitalWrite(VIBRATION_PIN, LOW);
  g_motor = false;
}

void update(uint32_t nowMs) {
  if (!g_active) {
    setMotor(false);
    return;
  }
  // Pulsa ON di awal tiap periode beat, OFF sisanya.
  uint32_t periodMs = 60000UL / g_bpm;
  setMotor(((nowMs - g_startMs) % periodMs) < (uint32_t)g_pulseMs);
}

void setParams(int bpm, int pulseMs) {
  g_bpm = clampBpm(bpm);
  g_pulseMs = clampPulse(pulseMs, g_bpm);
}

void start(uint32_t nowMs, int bpm, int pulseMs) {
  setParams(bpm, pulseMs);
  g_startMs = nowMs;
  g_active = true;
  update(nowMs);
}

void stop() {
  g_active = false;
  setMotor(false);
}

bool active() { return g_active; }
bool motorOn() { return g_motor; }

}  // namespace haptics
