#pragma once
// Format paket ESP-NOW antara anklet dan wristband.
#include <stdint.h>
#include "config.h"

constexpr uint32_t PROTO_MAGIC = 0x31455353;  // "SSE1"

enum MsgType : uint8_t {
  MSG_CUE_STATE    = 1,  // anklet -> wristband: status cue yang diinginkan
  MSG_WRIST_STATUS = 2,  // wristband -> anklet: status motor aktual + GSR
};

struct __attribute__((packed)) MsgHeader {
  uint32_t magic;
  uint8_t  type;
  uint8_t  pairId;
};

// Dikirim berulang (heartbeat). Wristband cukup mengikuti isi terakhir,
// jadi paket yang hilang tidak membuat status salah.
struct __attribute__((packed)) CueStateMsg {
  MsgHeader hdr;
  uint8_t  active;
  uint16_t cueId;    // naik tiap cue baru dimulai
  uint16_t bpm;
  uint16_t pulseMs;
};

struct __attribute__((packed)) WristStatusMsg {
  MsgHeader hdr;
  uint8_t  active;
  uint8_t  motor;
  uint16_t cueId;
  uint16_t gsr;      // ADC raw 0..4095 (rata-rata GSR_OVERSAMPLE pembacaan)
};

inline MsgHeader makeHeader(MsgType type) { return {PROTO_MAGIC, type, LINK_PAIR_ID}; }

inline int clampBpm(int bpm) {
  return bpm < CUE_MIN_BPM ? CUE_MIN_BPM : (bpm > CUE_MAX_BPM ? CUE_MAX_BPM : bpm);
}

// Lebar pulsa harus menyisakan jeda OFF minimal CUE_MIN_PULSE_MS dalam satu beat.
inline int clampPulse(int pulseMs, int bpm) {
  int maxPulse = (int)(60000 / clampBpm(bpm)) - CUE_MIN_PULSE_MS;
  return pulseMs < CUE_MIN_PULSE_MS ? CUE_MIN_PULSE_MS : (pulseMs > maxPulse ? maxPulse : pulseMs);
}
