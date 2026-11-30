// Nilai-nilai ini HARUS sama dengan firmware (src/common/config.h) dan
// tools/prepare_dataset.py agar dashboard menampilkan batas yang sebenarnya.

export const TARGET_RATE_HZ = 100
export const SAMPLE_PERIOD_MS = 1000 / TARGET_RATE_HZ

export const CUE_MIN_BPM = 40
export const CUE_MAX_BPM = 180
export const CUE_DEFAULT_BPM = 100
export const CUE_DEFAULT_PULSE_MS = 150
export const CUE_MIN_PULSE_MS = 50
export const CUE_MAX_DURATION_MS = 30_000

export const WRIST_STATUS_RATE_HZ = 20 // wristband kirim status + GSR tiap 50 ms

// Range sensor MPU6050 (±8 g, ±500 °/s) dan ADC 12-bit.
export const ACCEL_LIMIT = 8 * 9.80665 * 0.999 // m/s^2
export const GYRO_LIMIT = ((500 * Math.PI) / 180) * 0.999 // rad/s
export const ADC_MAX = 4095

// Batas kualitas DATA (sama dengan prepare_dataset.py), bukan threshold FoG.
export const QC_MAX_MISSED_RATIO = 0.01
export const QC_MAX_GAP_TICKS = 5 // 50 ms pada 100 Hz
export const QC_MIN_DURATION_S = 5

export const BUFFER_SECONDS = 60 // cukup untuk riwayat GSR 1 menit

/** Kebutuhan maksimum lebar pulsa: sisakan jeda OFF minimal CUE_MIN_PULSE_MS. */
export function maxPulseMs(bpm: number): number {
  return Math.floor(60_000 / bpm) - CUE_MIN_PULSE_MS
}

export function clampBpm(bpm: number): number {
  return Math.min(CUE_MAX_BPM, Math.max(CUE_MIN_BPM, Math.round(bpm)))
}

export function clampPulse(pulseMs: number, bpm: number): number {
  return Math.min(maxPulseMs(bpm), Math.max(CUE_MIN_PULSE_MS, Math.round(pulseMs)))
}
