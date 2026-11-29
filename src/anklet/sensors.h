#pragma once
#include <stdint.h>

// Satu sampel sinkron: MPU6050 dan FSR dibaca pada tick yang sama.
struct SensorSample {
  float ax, ay, az;  // m/s^2
  float gx, gy, gz;  // rad/s
  uint16_t fsr;      // ADC raw 0..4095
};

namespace sensors {
bool begin();                 // false jika MPU6050 tidak ditemukan
void read(SensorSample &out);
}
