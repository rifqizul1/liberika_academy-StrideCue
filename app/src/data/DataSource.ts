import type { ActivityId, SensorSample, SystemState } from './types'

// Kontrak antara UI dan sumber data. Implementasi saat ini: mockSource (simulasi).
// Implementasi berikutnya: backend FastAPI lokal —
//   WebSocket  -> onSamples + perubahan status
//   REST       -> perintah cue/recording dan riwayat sesi (sessions.csv)
export interface DataSource {
  /** Status terbaru (objek baru setiap kali berubah; aman untuk useSyncExternalStore). */
  getState(): SystemState
  subscribe(listener: () => void): () => void

  /** Sampel sensor terbaru dalam jendela `seconds` detik terakhir (urut waktu). */
  getSamples(seconds: number): SensorSample[]

  startCue(): void
  stopCue(): void
  setBpm(bpm: number): void
  setPulseMs(pulseMs: number): void

  startRecording(): void
  stopRecording(): void
  setActivity(id: ActivityId): void
  markEvent(): void
}

/** Kontrol khusus simulasi (tidak ada di backend asli). */
export interface SimulationControls {
  setConnected(device: 'anklet' | 'wristband', connected: boolean): void
  setFault(fault: 'fsrFlatline' | 'imuSaturation' | 'dropSamples', on: boolean): void
  getFaults(): Record<'fsrFlatline' | 'imuSaturation' | 'dropSamples', boolean>
}
