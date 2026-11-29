#pragma once
#include <stdint.h>

// Pemutar pola getaran ritmis non-blocking (metronom haptic) di wristband.
// Ritme dibangkitkan lokal agar tidak terpengaruh jitter radio.
namespace haptics {
void begin();
void update(uint32_t nowMs);  // panggil sesering mungkin dari loop()

void start(uint32_t nowMs, int bpm, int pulseMs);
void setParams(int bpm, int pulseMs);  // ubah ritme tanpa mengulang beat
void stop();
bool active();
bool motorOn();
}
