import { useState } from 'react'
import {
  Armchair, ChevronDown, Circle, DoorOpen, Ellipsis, Flag, Footprints, ListChecks, PersonStanding,
  RotateCw, Snowflake, Square, Tag,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { source, useNow, useSystem } from '../data/store'
import { ACTIVITIES } from '../data/activities'
import type { ActivityId, SessionSummary } from '../data/types'
import { Badge, Card, Row, formatDate, formatDuration, formatTime } from '../components/ui'

const ICONS: Record<ActivityId, LucideIcon> = {
  none: Tag, standing: PersonStanding, walking: Footprints, turning: RotateCw, doorway: DoorOpen,
  freezing: Snowflake, sitting: Armchair, other: Ellipsis,
}

export function Recording() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <RecordingControl />
        <ActivityLabels />
        <EventMarkers />
      </div>
      <SessionHistory />
    </div>
  )
}

function RecordingControl() {
  const rec = useSystem((s) => s.recording)
  const now = useNow(rec.active ? 250 : 1000)

  return (
    <Card className={rec.active ? 'ring-2 ring-error/30' : ''}>
      <div className="flex items-center justify-between">
        {rec.active ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-error px-3 py-1 text-xs font-bold tracking-wider text-white">
            <span className="rec-blink h-2 w-2 rounded-full bg-white" /> REC
          </span>
        ) : (
          <Badge tone="neutral">Idle</Badge>
        )}
        <span className="text-sm font-semibold text-slate-700 tabular-nums">{rec.sessionId ?? 'No active session'}</span>
      </div>

      <div className="my-5 text-center">
        <div className={`text-5xl font-bold tracking-tight tabular-nums ${rec.active ? 'text-slate-900' : 'text-slate-300'}`}>
          {formatDuration(rec.active && rec.startedAt ? now - rec.startedAt : 0)}
        </div>
        <div className="mt-1 text-xs text-slate-400">Recording duration</div>
      </div>

      <div className="mb-4">
        <Row label="Status">{rec.active ? <Badge tone="error">Recording</Badge> : <Badge tone="neutral">Stopped</Badge>}</Row>
        <Row label="Started">{rec.startedAt ? formatTime(rec.startedAt) : '—'}</Row>
      </div>

      {rec.active ? (
        <button onClick={() => source.stopRecording()}
          className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 text-base font-bold tracking-wide text-white transition active:scale-[0.98] hover:bg-slate-800">
          <Square size={18} fill="currentColor" /> STOP RECORDING
        </button>
      ) : (
        <button onClick={() => source.startRecording()}
          className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-error text-base font-bold tracking-wide text-white shadow-lg shadow-error/25 transition active:scale-[0.98] hover:bg-red-700">
          <Circle size={18} fill="currentColor" /> START RECORDING
        </button>
      )}
    </Card>
  )
}

function ActivityLabels() {
  const selected = useSystem((s) => s.recording.labelId)
  return (
    <Card title="Activity Label" icon={Tag}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ACTIVITIES.map((a) => {
          const Icon = ICONS[a.id]
          const on = a.id === selected
          return (
            <button
              key={a.id} aria-pressed={on}
              onClick={() => source.setActivity(on ? 'none' : a.id)}
              className={`relative flex min-h-[72px] flex-col items-start justify-between rounded-xl p-3 text-left ring-1 transition active:scale-[0.98] ${
                on ? 'bg-primary text-white ring-primary shadow-md shadow-primary/20' : 'bg-white text-slate-700 ring-slate-200 hover:ring-primary/40'
              }`}
            >
              <Icon size={20} className={on ? 'text-white' : a.id === 'freezing' ? 'text-secondary' : 'text-primary'} />
              <span className="mt-2 text-sm font-semibold leading-tight">{a.name}</span>
              {a.firmwareCode === null && (
                <span className={`absolute right-2 top-2 text-[10px] font-medium ${on ? 'text-white/80' : 'text-slate-400'}`}>no fw code</span>
              )}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-[11px] text-slate-400">
        Operator labels are provisional notes. Final FoG labels come from synchronised video.
      </p>
    </Card>
  )
}

function EventMarkers() {
  const rec = useSystem((s) => s.recording)
  return (
    <Card title="Event Marker" icon={Flag}>
      <button
        onClick={() => source.markEvent()} disabled={!rec.active}
        className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-secondary text-base font-bold tracking-wide text-white shadow-lg shadow-secondary/25 transition active:scale-[0.98] hover:brightness-95 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
      >
        <Flag size={20} /> MARK EVENT
      </button>
      {!rec.active && <p className="mt-2 text-center text-xs text-slate-400">Start a recording to add markers.</p>}

      {rec.markers.length > 0 && (
        <ol className="mt-3 max-h-60 divide-y divide-slate-100 overflow-y-auto">
          {rec.markers.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-2 text-sm">
              <span className="flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-secondary/15 text-[11px] font-bold text-cyan-700">{m.id}</span>
                <span className="text-slate-700">{m.label}</span>
              </span>
              <span className="text-right tabular-nums">
                <span className="font-semibold text-slate-800">+{formatDuration(m.elapsedMs)}</span>
                <span className="ml-2 text-xs text-slate-400">{formatTime(m.at)}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function SessionHistory() {
  const sessions = useSystem((s) => s.sessions)
  return (
    <Card title="Session History" icon={ListChecks} action={<span className="text-xs text-slate-400">sessions.csv</span>}>
      <div className="space-y-2">
        {sessions.map((s) => <SessionItem key={s.id} s={s} />)}
      </div>
    </Card>
  )
}

function SessionItem({ s }: { s: SessionSummary }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-xl ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3 p-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-900">{s.id}</span>
            <Badge tone={s.quality === 'PASS' ? 'success' : 'warning'}>{s.quality}</Badge>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {formatDate(s.date)} · {formatTime(s.date)} · <span className="tabular-nums">{formatDuration(s.durationS * 1000)}</span>
          </div>
          <div className="mt-1 truncate text-sm text-slate-700">{s.activity}</div>
        </div>
        <button
          onClick={() => setOpen(!open)} aria-expanded={open}
          className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
        >
          {open ? 'Hide' : 'View Details'}
          <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-100 px-3 pb-2">
          <Row label="Samples">{s.samples.toLocaleString('en-US')}</Row>
          <Row label="Missed ticks">{s.missedTicks}</Row>
          <Row label="Markers">{s.markers}</Row>
          <Row label="QC notes">{s.qcNotes.length ? s.qcNotes.join(', ') : 'None'}</Row>
        </div>
      )}
    </div>
  )
}
