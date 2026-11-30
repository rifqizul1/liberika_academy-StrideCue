import type { AnkletStatus, WristbandStatus } from '../data/types'
import type { Tone } from './ui'

const STALE_MS = 2000

/** Status koneksi sistem secara keseluruhan (dipakai header & Overview). */
export function systemConnection(
  anklet: AnkletStatus, wristband: WristbandStatus, lastReceivedAt: number | null, now: number,
): { tone: Tone; label: string; detail: string } {
  const fresh = lastReceivedAt !== null && now - lastReceivedAt < STALE_MS
  if (!anklet.connected || !fresh) {
    return { tone: 'error', label: 'Offline', detail: 'No data from anklet' }
  }
  if (wristband.link !== 'link_up') {
    return { tone: 'warning', label: 'Partial', detail: 'Wristband link lost' }
  }
  return { tone: 'success', label: 'Online', detail: 'Anklet and wristband connected' }
}
