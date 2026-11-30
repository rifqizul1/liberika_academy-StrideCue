// Model data dashboard. Bentuk SensorSample sama dengan satu baris CSV firmware:
// session,seq,t_us,ax,ay,az,gx,gy,gz,fsr,gsr,label,marker,cue,motor

export interface SensorSample {
  session: number
  seq: number
  tUs: number // mikrodetik sejak boot anklet
  ax: number; ay: number; az: number // m/s^2
  gx: number; gy: number; gz: number // rad/s
  fsr: number // ADC 0..4095
  gsr: number // ADC 0..4095, -1 = wristband tidak terhubung
  label: number
  marker: number
  cue: 0 | 1
  motor: 0 | 1
  receivedAt: number // waktu diterima dashboard (ms epoch)
}

export interface AnkletStatus {
  connected: boolean
  sensorsOk: boolean // pesan "# sensors_ok" dari firmware
  mpuOk: boolean
  fsrOk: boolean
  rateHz: number
  missedTicks: number
  lastSeq: number | null
  lastTUs: number | null
}

export interface WristbandStatus {
  connected: boolean
  link: 'link_up' | 'link_lost'
  gsrOk: boolean
  rateHz: number
  /** Belum dilaporkan firmware (paket status belum punya nomor urut): null. */
  missedSamples: number | null
}

export interface CueState {
  active: boolean
  motorOn: boolean
  bpm: number
  pulseMs: number
  startedAt: number | null // ms epoch
}

export interface EventMarker {
  id: number
  at: number // ms epoch
  elapsedMs: number // sejak awal sesi
  label: string
}

export interface RecordingState {
  active: boolean
  sessionId: string | null
  startedAt: number | null
  labelId: ActivityId
  markers: EventMarker[]
}

export type Quality = 'PASS' | 'CEK'

export interface SessionSummary {
  id: string
  date: number // ms epoch awal sesi
  durationS: number
  activity: string
  quality: Quality
  qcNotes: string[]
  samples: number
  missedTicks: number
  markers: number
}

export type ActivityId =
  | 'none' | 'standing' | 'walking' | 'turning' | 'doorway' | 'freezing' | 'sitting' | 'other'

export interface SystemState {
  anklet: AnkletStatus
  wristband: WristbandStatus
  lastReceivedAt: number | null
  cue: CueState
  recording: RecordingState
  sessions: SessionSummary[]
}
