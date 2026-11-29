#pragma once
#include <stdint.h>

// Penghubung anklet ke wristband. Memiliki status cue dan mengirimnya ke
// wristband tiap LINK_HEARTBEAT_MS (dan langsung saat berubah). Wristband
// mengirim status motor aktual + nilai GSR, dicatat di kolom CSV `motor`/`gsr`.
// Tahap ini: cue hanya dimulai manual oleh operator.
namespace wrist_link {
bool begin();
void update(uint32_t nowMs);  // heartbeat, auto-stop, deteksi link putus

void start(uint32_t nowMs);
void stop();
void setBpm(int bpm);
void setPulseMs(int pulseMs);

bool active();     // cue yang diperintahkan anklet
bool motorOn();    // motor menurut laporan wristband (false jika link putus)
bool linkUp();
int16_t gsr();     // GSR terakhir dari wristband, -1 jika link putus
int bpm();
int pulseMs();
}
