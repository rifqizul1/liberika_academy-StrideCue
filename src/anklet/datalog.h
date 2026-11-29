#pragma once
#include <stdint.h>
#include "sensors.h"

// Metadata yang menyertai setiap baris dataset.
struct RowMeta {
  uint16_t session;  // nomor sesi rekaman sejak boot
  uint32_t seq;      // indeks tick sampling dalam sesi (loncatan = sampel hilang)
  int64_t  tUs;      // waktu sampel, mikrodetik sejak boot
  uint8_t  label;    // label aktivitas dari operator (0 = tanpa label)
  uint16_t marker;   // penghitung marker sinkronisasi (naik tiap tombol 'm')
  bool     cue;      // sesi cue aktif
  bool     motor;    // status motor menurut laporan wristband
  int16_t  gsr;      // GSR terakhir dari wristband, -1 = tidak tersedia
};

// Format CSV. Baris non-data selalu diawali '#'.
namespace datalog {
void printHeader();
void printRow(const RowMeta &m, const SensorSample &s);
}
