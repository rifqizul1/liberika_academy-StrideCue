// Sumber data SIMULASI untuk tahap desain. Meniru perilaku firmware StrideCue:
// sampling 100 Hz, GSR 20 Hz dari wristband, cue ritmis dengan auto-stop 30 s,
// dan QC sesi seperti tools/prepare_dataset.py. Diganti dengan backend asli nanti.

import type { DataSource, SimulationControls } from './DataSource'
import type {
  ActivityId, CueState, EventMarker, Quality, RecordingState, SensorSample, SessionSummary,
  SystemState,
} from './types'
import { ACTIVITIES, activityName } from './activities'
import {
  ACCEL_LIMIT, BUFFER_SECONDS, CUE_DEFAULT_BPM, CUE_DEFAULT_PULSE_MS, CUE_MAX_DURATION_MS,
  GYRO_LIMIT, QC_MAX_MISSED_RATIO, QC_MIN_DURATION_S, SAMPLE_PERIOD_MS, TARGET_RATE_HZ,
  WRIST_STATUS_RATE_HZ, clampBpm, clampPulse,
} from './constants'

type Fault = 'fsrFlatline' | 'imuSaturation' | 'dropSamples'

const TICK_MS = 50
const STATUS_MS = 250
const MAX_SAMPLES = BUFFER_SECONDS * TARGET_RATE_HZ

const noise = (amp: number) => (Math.random() * 2 - 1) * amp
const clampAdc = (v: number) => Math.max(0, Math.min(4095, Math.round(v)))

function seedSessions(now: number): SessionSummary[] {
  const day = 86_400_000
  const mk = (n: number, ago: number, dur: number, act: string, quality: Quality, notes: string[] = []): SessionSummary => ({
    id: `SES-${String(n).padStart(3, '0')}`, date: now - ago, durationS: dur, activity: act, quality,
    qcNotes: notes, samples: Math.round(dur * TARGET_RATE_HZ), missedTicks: quality === 'PASS' ? 0 : 214, markers: 2,
  })
  return [
    mk(4, 0.1 * day, 96.4, 'Walking Straight, Turning', 'PASS'),
    mk(3, 0.12 * day, 62.0, 'Doorway', 'CEK', ['missed_ticks_high']),
    mk(2, 1.2 * day, 41.7, 'Standing', 'PASS'),
    mk(1, 1.25 * day, 120.3, 'Walking Straight', 'PASS'),
  ]
}

export function createMockSource(): DataSource & { simulation: SimulationControls } {
  const listeners = new Set<() => void>()
  const buffer: SensorSample[] = []
  const faults: Record<Fault, boolean> = { fsrFlatline: false, imuSaturation: false, dropSamples: false }
  const conn = { anklet: true, wristband: true }

  const bootAt = Date.now()
  let nextSampleAt = bootAt
  let seq = 0
  let missedTicks = 0
  let marker = 0
  let gsr = 1750
  let lastGsrUpdate = 0
  let sessionCounter = 4

  // Statistik sesi rekaman (untuk QC saat STOP).
  let rec = { samples: 0, missed: 0, fsrMin: Infinity, fsrMax: -Infinity, sat: 0, cue: 0, motor: 0, activities: new Set<string>() }

  let state: SystemState = {
    anklet: { connected: true, sensorsOk: true, mpuOk: true, fsrOk: true, rateHz: 0, missedTicks: 0, lastSeq: null, lastTUs: null },
    wristband: { connected: true, link: 'link_up', gsrOk: true, rateHz: WRIST_STATUS_RATE_HZ, missedSamples: 0 },
    lastReceivedAt: null,
    cue: { active: false, motorOn: false, bpm: CUE_DEFAULT_BPM, pulseMs: CUE_DEFAULT_PULSE_MS, startedAt: null },
    recording: { active: false, sessionId: null, startedAt: null, labelId: 'none', markers: [] },
    sessions: seedSessions(bootAt),
  }

  const emit = () => listeners.forEach((l) => l())

  /** Ganti subtree yang berubah saja (structural sharing) agar selector stabil. */
  function patch<K extends keyof SystemState>(key: K, value: SystemState[K]) {
    state = { ...state, [key]: value }
  }
  const setCue = (c: Partial<CueState>) => patch('cue', { ...state.cue, ...c })
  const setRec = (r: Partial<RecordingState>) => patch('recording', { ...state.recording, ...r })

  function motorPhaseOn(now: number): boolean {
    const { active, startedAt, bpm, pulseMs } = state.cue
    if (!active || startedAt === null || !conn.wristband) return false
    return (now - startedAt) % (60_000 / bpm) < pulseMs
  }

  function generate(t: number): SensorSample | null {
    const tick = seq++
    if (faults.dropSamples && Math.random() < 0.03) {
      missedTicks++
      if (state.recording.active) rec.missed++
      return null
    }
    const sec = (t - bootAt) / 1000
    const act: ActivityId = state.recording.labelId
    const still = act === 'standing' || act === 'sitting'
    const freezing = act === 'freezing'

    let ax: number, ay: number, az: number, gx: number, gy: number, gz: number, fsr: number
    if (still) {
      ax = noise(0.08); ay = 9.81 + noise(0.08); az = noise(0.08)
      gx = noise(0.02); gy = noise(0.02); gz = noise(0.02)
      fsr = (act === 'sitting' ? 600 : 2400) + noise(40)
    } else if (freezing) {
      const tremor = Math.sin(2 * Math.PI * 5.5 * sec) // gemetar 3–8 Hz khas FoG
      ax = 0.6 * tremor + noise(0.1); ay = 9.81 + 0.4 * tremor + noise(0.1); az = 0.3 * tremor + noise(0.1)
      gx = 0.15 * tremor + noise(0.03); gy = 0.5 * tremor + noise(0.05); gz = noise(0.03)
      fsr = 1500 + 500 * tremor + noise(60)
    } else {
      const period = act === 'turning' ? 1.3 : 1.1
      const ph = (sec / period) % 1
      const w = 2 * Math.PI * ph
      ax = 1.6 * Math.sin(w) + 0.6 * Math.sin(2 * w) + noise(0.15)
      ay = 9.81 + 2.2 * Math.sin(w + 1) + noise(0.15)
      az = 0.8 * Math.sin(w + 2) + (act === 'turning' ? 1.2 : 0) + noise(0.15)
      gx = 0.4 * Math.sin(w + 0.5) + noise(0.04)
      gy = 2.6 * Math.sin(w) + noise(0.06)
      gz = (act === 'turning' ? 1.1 : 0.3 * Math.sin(w)) + noise(0.04)
      fsr = ph < 0.6 ? 2500 + 700 * Math.sin((Math.PI * ph) / 0.6) : 150
      fsr += noise(35)
    }
    if (faults.imuSaturation && tick % 200 < 3) ax = 80
    if (faults.fsrFlatline) fsr = 0

    // GSR diperbarui 20 Hz oleh wristband (sample-and-hold di anklet).
    if (t - lastGsrUpdate >= 1000 / WRIST_STATUS_RATE_HZ) {
      gsr = Math.max(1200, Math.min(2400, gsr + noise(6) + (state.cue.active ? 1.2 : -0.2)))
      lastGsrUpdate = t
    }
    const motor = motorPhaseOn(t)
    const code = ACTIVITIES.find((a) => a.id === act)?.firmwareCode ?? 0

    const s: SensorSample = {
      session: state.recording.active ? sessionCounter : 0,
      seq: tick,
      tUs: Math.round((t - bootAt) * 1000),
      ax, ay, az, gx, gy, gz,
      fsr: clampAdc(fsr),
      gsr: conn.wristband ? Math.round(gsr) : -1,
      label: code, marker,
      cue: state.cue.active ? 1 : 0,
      motor: motor ? 1 : 0,
      receivedAt: t,
    }
    if (state.recording.active) {
      rec.samples++
      rec.fsrMin = Math.min(rec.fsrMin, s.fsr)
      rec.fsrMax = Math.max(rec.fsrMax, s.fsr)
      if (Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az)) >= ACCEL_LIMIT ||
          Math.max(Math.abs(gx), Math.abs(gy), Math.abs(gz)) >= GYRO_LIMIT) rec.sat++
      rec.cue += s.cue
      rec.motor += s.motor
    }
    return s
  }

  function tick() {
    const now = Date.now()
    let changed = false

    if (conn.anklet) {
      while (nextSampleAt <= now) {
        const s = generate(nextSampleAt)
        if (s) buffer.push(s)
        nextSampleAt += SAMPLE_PERIOD_MS
      }
      if (buffer.length > MAX_SAMPLES) buffer.splice(0, buffer.length - MAX_SAMPLES)
    } else {
      nextSampleAt = now // anklet terputus: tidak ada data masuk
    }

    // Auto-stop cue (dimiliki anklet di firmware).
    if (state.cue.active && state.cue.startedAt !== null && now - state.cue.startedAt >= CUE_MAX_DURATION_MS) {
      setCue({ active: false, motorOn: false, startedAt: null })
      changed = true
    }
    const motorOn = motorPhaseOn(now)
    if (motorOn !== state.cue.motorOn) {
      setCue({ motorOn })
      changed = true
    }
    if (changed) emit()
  }

  function refreshStatus() {
    const now = Date.now()
    const last = buffer[buffer.length - 1]
    // Rate dari rentang waktu sampel 1 detik terakhir (sama dengan halaman Diagnostics).
    let first = buffer.length
    while (first > 0 && buffer[first - 1].receivedAt > now - 1000) first--
    const n = buffer.length - first
    const spanS = n > 1 ? (buffer[buffer.length - 1].receivedAt - buffer[first].receivedAt) / 1000 : 0
    const rateHz = spanS > 0 ? Math.round((n - 1) / spanS) : 0
    const fsrRecent = buffer.slice(-200).map((s) => s.fsr)
    const fsrOk = fsrRecent.length < 2 || Math.max(...fsrRecent) !== Math.min(...fsrRecent)

    patch('anklet', {
      connected: conn.anklet,
      sensorsOk: conn.anklet,
      mpuOk: conn.anklet,
      fsrOk: conn.anklet && fsrOk,
      rateHz: conn.anklet ? rateHz : 0,
      missedTicks,
      lastSeq: last?.seq ?? null,
      lastTUs: last?.tUs ?? null,
    })
    const wristUp = conn.wristband && conn.anklet
    patch('wristband', {
      connected: conn.wristband,
      link: wristUp ? 'link_up' : 'link_lost',
      gsrOk: wristUp,
      rateHz: wristUp ? WRIST_STATUS_RATE_HZ : 0,
      missedSamples: wristUp ? 0 : null,
    })
    patch('lastReceivedAt', last?.receivedAt ?? null)
    emit()
  }

  setInterval(tick, TICK_MS)
  setInterval(refreshStatus, STATUS_MS)

  const source: DataSource & { simulation: SimulationControls } = {
    getState: () => state,
    subscribe(l) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    getSamples(seconds) {
      const since = Date.now() - seconds * 1000
      let i = buffer.length
      while (i > 0 && buffer[i - 1].receivedAt >= since) i--
      return buffer.slice(i)
    },

    startCue() {
      setCue({ active: true, startedAt: Date.now() })
      emit()
    },
    stopCue() {
      setCue({ active: false, motorOn: false, startedAt: null })
      emit()
    },
    setBpm(bpm) {
      const b = clampBpm(bpm)
      setCue({ bpm: b, pulseMs: clampPulse(state.cue.pulseMs, b) })
      emit()
    },
    setPulseMs(pulseMs) {
      setCue({ pulseMs: clampPulse(pulseMs, state.cue.bpm) })
      emit()
    },

    startRecording() {
      if (state.recording.active) return
      sessionCounter++
      rec = { samples: 0, missed: 0, fsrMin: Infinity, fsrMax: -Infinity, sat: 0, cue: 0, motor: 0, activities: new Set() }
      if (state.recording.labelId !== 'none') rec.activities.add(activityName(state.recording.labelId))
      setRec({ active: true, sessionId: `SES-${String(sessionCounter).padStart(3, '0')}`, startedAt: Date.now(), markers: [] })
      emit()
    },
    stopRecording() {
      const r = state.recording
      if (!r.active || r.startedAt === null || r.sessionId === null) return
      const durationS = (Date.now() - r.startedAt) / 1000
      const notes: string[] = []
      if (rec.missed / Math.max(1, rec.samples + rec.missed) > QC_MAX_MISSED_RATIO) notes.push('missed_ticks_high')
      if (durationS < QC_MIN_DURATION_S) notes.push('too_short')
      if (rec.samples > 1 && rec.fsrMin === rec.fsrMax) notes.push('fsr_flat')
      if (rec.sat > 0) notes.push('imu_saturation')
      if (rec.cue > 0 && rec.motor === 0) notes.push('cue_no_ack')
      const summary: SessionSummary = {
        id: r.sessionId, date: r.startedAt, durationS: Math.round(durationS * 10) / 10,
        activity: rec.activities.size ? [...rec.activities].join(', ') : 'Unlabeled',
        quality: notes.length ? 'CEK' : 'PASS', qcNotes: notes,
        samples: rec.samples, missedTicks: rec.missed, markers: r.markers.length,
      }
      patch('sessions', [summary, ...state.sessions])
      setRec({ active: false, sessionId: null, startedAt: null, markers: [] })
      emit()
    },
    setActivity(id) {
      if (state.recording.active && id !== 'none') rec.activities.add(activityName(id))
      setRec({ labelId: id })
      emit()
    },
    markEvent() {
      const r = state.recording
      if (!r.active || r.startedAt === null) return
      marker++
      const now = Date.now()
      const m: EventMarker = { id: marker, at: now, elapsedMs: now - r.startedAt, label: activityName(r.labelId) }
      setRec({ markers: [m, ...r.markers] })
      emit()
    },

    simulation: {
      setConnected(device, connected) {
        conn[device] = connected
        if (device === 'wristband' && !connected) setCue({ motorOn: false })
        refreshStatus()
      },
      setFault(fault, on) {
        faults[fault] = on
        refreshStatus()
      },
      getFaults: () => ({ ...faults }),
    },
  }
  return source
}
