#include "sensors.h"
#include "config.h"

#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>

namespace {
Adafruit_MPU6050 mpu;
}

namespace sensors {

bool begin() {
  Wire.begin(SDA_PIN, SCL_PIN);
  if (!mpu.begin()) {
    return false;
  }
  Wire.setClock(I2C_CLOCK_HZ);

  // Konfigurasi sama dengan pengujian sebelumnya.
  mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
  mpu.setGyroRange(MPU6050_RANGE_500_DEG);
  mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);

  analogReadResolution(12);
  analogSetPinAttenuation(FSR_PIN, ADC_11db);
  return true;
}

void read(SensorSample &out) {
  sensors_event_t accel, gyro, temp;
  mpu.getEvent(&accel, &gyro, &temp);

  out.ax = accel.acceleration.x;
  out.ay = accel.acceleration.y;
  out.az = accel.acceleration.z;
  out.gx = gyro.gyro.x;
  out.gy = gyro.gyro.y;
  out.gz = gyro.gyro.z;
  out.fsr = analogRead(FSR_PIN);
}

}  // namespace sensors
