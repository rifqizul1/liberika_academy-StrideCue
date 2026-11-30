// Penilaian kesehatan perangkat dari state + jendela sampel terbaru.
// Batasnya mengikuti QC dataset (prepare_dataset.py), bukan threshold FoG.

import type { SensorSample, SystemState } from './types'
import {
  ACCEL_LIMIT, GYRO_LIMIT, QC_MAX_GAP_TICKS, QC_MAX_MISSED_RATIO, TARGET_RATE_HZ,
} from './constants'

export type Level = 'normal' | 'warning' | 'error'

export interface DiagItem {
  key: string
  title: string
  value: string
  detail: string
  level: Level
}

export interface DiagSummary {
  level: Level
  title: string
  message: string
}

const CHANNELS = ['ax', 'ay', 'az', 'gx', 'gy', 'gz', 'fsr', 'gsr'] as const
const STALE_MS = 2000 // data lebih tua dari ini dianggap tidak ada

export function computeDiagnostics(state: SystemState, window: SensorSample[], now: number) {
  const { anklet } = state
  const ageMs = state.lastReceivedAt === null ? Infinity : Math.max(0, now - state.lastReceivedAt)
  const n = window.length
  const hasData = n > 0 && ageMs <= STALE_MS

  // Sampling rate aktual dari rentang waktu jendela.
  const spanS = n > 1 ? (window[n - 1].receivedAt - window[0].receivedAt) / 1000 : 0
  const rate = spanS > 0 ? (n - 1) / spanS : 0
  const rateErr = Math.abs(rate - TARGET_RATE_HZ) / TARGET_RATE_HZ

  let maxGap = 0
  for (let i = 1; i < n; i++) maxGap = Math.max(maxGap, window[i].seq - window[i - 1].seq - 1)

  const flat = hasData && n >= 50
    ? CHANNELS.filter((c) => {
        if (c === 'gsr' && window[n - 1].gsr < 0) return false // wristband terputus, bukan flatline
        let lo = Infinity, hi = -Infinity
        for (const s of window) { lo = Math.min(lo, s[c]); hi = Math.max(hi, s[c]) }
        return lo === hi
      })
    : []

  const sat = window.filter((s) =>
    Math.max(Math.abs(s.ax), Math.abs(s.ay), Math.abs(s.az)) >= ACCEL_LIMIT ||
    Math.max(Math.abs(s.gx), Math.abs(s.gy), Math.abs(s.gz)) >= GYRO_LIMIT).length

  const totalTicks = (anklet.lastSeq ?? 0) + 1
  const missedRatio = anklet.missedTicks / Math.max(1, totalTicks)

  const items: DiagItem[] = [
    {
      key: 'sensors_ok', title: 'sensors_ok',
      value: anklet.sensorsOk ? 'OK' : 'Not reported',
      detail: 'MPU6050 initialised at boot',
      level: anklet.sensorsOk ? 'normal' : 'error',
    },
    {
      key: 'seq', title: 'seq',
      value: anklet.lastSeq === null ? '—' : anklet.lastSeq.toLocaleString('en-US'),
      detail: 'Latest sample index',
      level: hasData ? 'normal' : 'error',
    },
    {
      key: 't_us', title: 't_us',
      value: anklet.lastTUs === null ? '—' : `${(anklet.lastTUs / 1e6).toFixed(2)} s`,
      detail: 'Anklet time since boot',
      level: hasData ? 'normal' : 'error',
    },
    {
      key: 'missed', title: 'missed_ticks',
      value: anklet.missedTicks.toLocaleString('en-US'),
      detail: `${(missedRatio * 100).toFixed(2)}% of ticks (limit ${QC_MAX_MISSED_RATIO * 100}%)`,
      level: anklet.missedTicks === 0 ? 'normal' : missedRatio <= QC_MAX_MISSED_RATIO ? 'warning' : 'error',
    },
    {
      key: 'rate', title: 'Actual Sampling Rate',
      value: hasData ? `${rate.toFixed(1)} Hz` : '—',
      detail: `Measured over last ${spanS.toFixed(1)} s`,
      level: !hasData ? 'error' : rateErr <= 0.02 ? 'normal' : rateErr <= 0.1 ? 'warning' : 'error',
    },
    {
      key: 'target', title: 'Target Sampling Rate',
      value: `${TARGET_RATE_HZ} Hz`, detail: 'Firmware SAMPLE_RATE_HZ', level: 'normal',
    },
    {
      key: 'gap', title: 'Sequence Gap',
      value: hasData ? `${maxGap} tick${maxGap === 1 ? '' : 's'}` : '—',
      detail: `Largest jump in seq (limit ${QC_MAX_GAP_TICKS})`,
      level: !hasData ? 'error' : maxGap === 0 ? 'normal' : maxGap <= QC_MAX_GAP_TICKS ? 'warning' : 'error',
    },
    {
      key: 'flat', title: 'Sensor Flatline',
      value: flat.length ? flat.join(', ') : hasData ? 'None' : '—',
      detail: 'Channel not changing at all',
      level: !hasData ? 'error' : flat.length ? 'error' : 'normal',
    },
    {
      key: 'sat', title: 'IMU Saturation',
      value: hasData ? `${sat} sample${sat === 1 ? '' : 's'}` : '—',
      detail: 'Reached ±8 g / ±500 °/s',
      level: !hasData ? 'error' : sat === 0 ? 'normal' : 'warning',
    },
    {
      key: 'last', title: 'Last Received',
      value: ageMs === Infinity ? 'Never' : ageMs < 1000 ? `${Math.round(ageMs)} ms ago` : `${(ageMs / 1000).toFixed(1)} s ago`,
      detail: state.lastReceivedAt ? new Date(state.lastReceivedAt).toLocaleTimeString('en-GB') : 'No data',
      level: ageMs <= 500 ? 'normal' : ageMs <= STALE_MS ? 'warning' : 'error',
    },
  ]

  const errors = items.filter((i) => i.level === 'error')
  const warnings = items.filter((i) => i.level === 'warning')
  const summary: DiagSummary = errors.length
    ? { level: 'error', title: 'Not ready for dataset recording',
        message: `Fix: ${errors.map((e) => e.title).join(', ')}.` }
    : warnings.length
      ? { level: 'warning', title: 'Usable with caution',
          message: `Check: ${warnings.map((w) => w.title).join(', ')}. Recordings may be flagged CEK.` }
      : { level: 'normal', title: 'Ready to record dataset',
          message: 'All checks passed. Sessions should pass quality control.' }

  return { items, summary }
}
