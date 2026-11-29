#pragma once
#include <stdint.h>

// ===== Pin ANKLET (sama dengan konfigurasi yang sudah teruji) =====
constexpr int SDA_PIN = 21;
constexpr int SCL_PIN = 22;
constexpr int FSR_PIN = 35;  // ADC1: tetap bisa dipakai saat Wi-Fi/ESP-NOW aktif

// ===== Pin WRISTBAND (ESP32 kedua) =====
constexpr int VIBRATION_PIN = 25;  // sama dengan pin motor yang sudah teruji
constexpr int GSR_PIN       = 34;  // ADC1 (ADC2 tidak bisa dipakai saat Wi-Fi aktif)
constexpr int LINK_LED_PIN  = 2;   // LED biru onboard DevKit V1: menyala = link OK

// ===== Akuisisi (anklet) =====
constexpr uint32_t SERIAL_BAUD      = 460800;  // harus sama dengan monitor_speed
constexpr uint32_t SAMPLE_RATE_HZ   = 100;
constexpr int64_t  SAMPLE_PERIOD_US = 1000000 / SAMPLE_RATE_HZ;
constexpr uint32_t I2C_CLOCK_HZ     = 400000;

// ===== Haptic cue =====
constexpr int      CUE_DEFAULT_BPM      = 100;
constexpr int      CUE_DEFAULT_PULSE_MS = 150;
constexpr int      CUE_MIN_BPM          = 40;
constexpr int      CUE_MAX_BPM          = 180;
constexpr int      CUE_MIN_PULSE_MS     = 50;
constexpr uint32_t CUE_MAX_DURATION_MS  = 30000;  // auto-stop demi keamanan (di anklet)

// ===== Link ESP-NOW =====
constexpr uint8_t  LINK_CHANNEL      = 1;    // kanal Wi-Fi, harus sama di kedua alat
constexpr uint8_t  LINK_PAIR_ID      = 1;    // ubah jika ada >1 set StrideCue berdekatan
constexpr uint32_t LINK_HEARTBEAT_MS = 200;  // anklet kirim status cue tiap 200 ms
constexpr uint32_t LINK_TIMEOUT_MS   = 1000; // tanpa paket selama ini = link putus
constexpr uint32_t WRIST_STATUS_MS   = 50;   // wristband kirim status + GSR tiap 50 ms (20 Hz)
constexpr int      GSR_OVERSAMPLE    = 8;    // rata-rata 8 pembacaan ADC per nilai GSR
