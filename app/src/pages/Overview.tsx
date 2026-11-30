import type { ReactNode } from 'react'
import { Disc, Footprints, ListChecks, Radio, Vibrate, Watch } from 'lucide-react'
import { useNow, useSystem } from '../data/store'
import { systemConnection } from '../components/status'
import { Badge, Card, Row, formatDuration, formatTime } from '../components/ui'
import type { PageId } from '../components/AppShell'

const okBadge = (ok: boolean, okText = 'OK', badText = 'Error') =>
  <Badge tone={ok ? 'success' : 'error'}>{ok ? okText : badText}</Badge>

export function Overview({ onNavigate }: { onNavigate: (p: PageId) => void }) {
  const now = useNow(1000)
  const anklet = useSystem((s) => s.anklet)
  const wristband = useSystem((s) => s.wristband)
  const last = useSystem((s) => s.lastReceivedAt)
  const cue = useSystem((s) => s.cue)
  const recording = useSystem((s) => s.recording)
  const sessions = useSystem((s) => s.sessions)
  const conn = systemConnection(anklet, wristband, last, now)
  const lastSession = sessions[0]

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* System status */}
      <Card className="md:col-span-2">
        <div className="flex items-center gap-4">
          <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${
            conn.tone === 'success' ? 'bg-success/10 text-success' : conn.tone === 'warning' ? 'bg-warning/15 text-amber-600' : 'bg-error/10 text-error'
          }`}>
            <Radio size={26} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium uppercase tracking-wide text-slate-400">System Status</div>
            <div className="text-lg font-bold text-slate-900">{conn.label}</div>
            <div className="truncate text-sm text-slate-500">{conn.detail}</div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <MiniStatus label="Anklet" ok={conn.tone !== 'error'} />
          <MiniStatus label="Wristband" ok={conn.tone === 'success'} />
          <div className="rounded-xl bg-slate-50 px-2 py-2.5">
            <div className="text-[11px] text-slate-400">Last data</div>
            <div className="text-sm font-semibold tabular-nums text-slate-800">{last ? formatTime(last) : '—'}</div>
          </div>
        </div>
      </Card>

      {/* Device cards */}
      <Card title="Anklet" icon={Footprints} action={okBadge(anklet.connected, 'Connected', 'Disconnected')}>
        <Row label="MPU6050">{okBadge(anklet.connected && anklet.mpuOk)}</Row>
        <Row label="FSR">{okBadge(anklet.connected && anklet.fsrOk)}</Row>
        <Row label="Sampling Rate">{anklet.connected ? `${anklet.rateHz} Hz` : '—'}</Row>
        <Row label="Missed Samples">{anklet.missedTicks.toLocaleString('en-US')}</Row>
      </Card>

      <Card title="Wristband" icon={Watch} action={okBadge(wristband.connected, 'Connected', 'Disconnected')}>
        <Row label="GSR">{okBadge(wristband.gsrOk)}</Row>
        <Row label="Link">
          <Badge tone={wristband.link === 'link_up' ? 'success' : 'error'}>{wristband.link}</Badge>
        </Row>
        <Row label="Sampling Rate">{wristband.rateHz ? `${wristband.rateHz} Hz` : '—'}</Row>
        <Row label="Missed Samples">{wristband.missedSamples ?? '—'}</Row>
      </Card>

      {/* Experiment summary */}
      <Card title="Experiment Summary" icon={ListChecks} className="md:col-span-2">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryTile
            icon={Disc} label="Active Session" onClick={() => onNavigate('recording')}
            value={recording.active ? recording.sessionId! : 'None'}
            sub={recording.active && recording.startedAt ? formatDuration(now - recording.startedAt) : 'Not recording'}
            highlight={recording.active ? 'error' : undefined}
          />
          <SummaryTile
            icon={Vibrate} label="Cue Status" onClick={() => onNavigate('cue')}
            value={cue.active ? 'Active' : 'Inactive'}
            sub={`${cue.bpm} BPM · ${cue.pulseMs} ms`}
            highlight={cue.active ? 'primary' : undefined}
          />
          <SummaryTile icon={ListChecks} label="Total Sessions" value={String(sessions.length)} sub="sessions.csv" onClick={() => onNavigate('recording')} />
          <SummaryTile
            icon={ListChecks} label="Last Quality" onClick={() => onNavigate('recording')}
            value={lastSession ? <Badge tone={lastSession.quality === 'PASS' ? 'success' : 'warning'}>{lastSession.quality}</Badge> : '—'}
            sub={lastSession?.id ?? 'No sessions'}
          />
        </div>
      </Card>
    </div>
  )
}

function MiniStatus({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-2.5">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className={`flex items-center justify-center gap-1.5 text-sm font-semibold ${ok ? 'text-success' : 'text-error'}`}>
        <span className={`h-2 w-2 rounded-full ${ok ? 'bg-success' : 'bg-error'}`} />
        {ok ? 'Online' : 'Offline'}
      </div>
    </div>
  )
}

function SummaryTile({
  icon: Icon, label, value, sub, highlight, onClick,
}: {
  icon: typeof Disc; label: string; value: ReactNode; sub: string
  highlight?: 'error' | 'primary'; onClick: () => void
}) {
  const ring = highlight === 'error' ? 'ring-error/30 bg-error/5' : highlight === 'primary' ? 'ring-primary/30 bg-primary/5' : 'ring-slate-200 bg-white'
  return (
    <button onClick={onClick} className={`rounded-xl p-3 text-left ring-1 transition hover:shadow-sm ${ring}`}>
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
        <Icon size={13} /> {label}
      </div>
      <div className="mt-1 text-base font-bold text-slate-900">{value}</div>
      <div className="truncate text-xs text-slate-500 tabular-nums">{sub}</div>
    </button>
  )
}
