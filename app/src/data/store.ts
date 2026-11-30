import { useEffect, useState, useSyncExternalStore } from 'react'
import type { DataSource, SimulationControls } from './DataSource'
import type { SensorSample, SystemState } from './types'
import { createMockSource } from './mockSource'

// ===== Titik penggantian sumber data =====
// Saat backend FastAPI siap, ganti baris ini dengan implementasi WebSocket/REST
// yang memenuhi interface DataSource. Komponen UI tidak perlu diubah.
const mock = createMockSource()
export const source: DataSource = mock
export const simulation: SimulationControls | null = mock.simulation

/** Ambil sebagian state. Selector harus mengembalikan subtree/primitive, bukan objek baru. */
export function useSystem<T>(selector: (s: SystemState) => T): T {
  return useSyncExternalStore(source.subscribe, () => selector(source.getState()))
}

/** Waktu sekarang yang diperbarui berkala (jam, countdown, grafik). */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

/** Jendela sampel terbaru, di-refresh tiap `intervalMs` (default 10 fps agar ringan di HP). */
export function useSamples(seconds: number, intervalMs = 100): SensorSample[] {
  useNow(intervalMs)
  return source.getSamples(seconds)
}
