import { useState } from 'react'
import { Activity, Droplets, Footprints, Maximize2, Minimize2 } from 'lucide-react'
import { useSamples, useSystem } from '../data/store'
import type { SensorSample } from '../data/types'
import { SensorChart, minMax, type ChartLine } from '../components/SensorChart'
import { Badge, Card, Segmented, Stat } from '../components/ui'

type Range = 5 | 10 | 30
const RANGES: { value: Range; label: string }[] = [
  { value: 5, label: '5s' }, { value: 10, label: '10s' }, { value: 30, label: '30s' },
]

const AXIS = { x: 'var(--color-axis-x)', y: 'var(--color-axis-y)', z: 'var(--color-axis-z)' }
const ACCEL: ChartLine[] = [
  { key: 'ax', name: 'ax', color: AXIS.x }, { key: 'ay', name: 'ay', color: AXIS.y }, { key: 'az', name: 'az', color: AXIS.z },
]
const GYRO: ChartLine[] = [
  { key: 'gx', name: 'gx', color: AXIS.x }, { key: 'gy', name: 'gy', color: AXIS.y }, { key: 'gz', name: 'gz', color: AXIS.z },
]

export function Monitoring() {
  const [range, setRange] = useState<Range>(10)
  const samples = useSamples(range)
  const gsrSamples = useSamples(60, 250) // GSR berubah lambat: refresh 4 fps
  const rateHz = useSystem((s) => s.anklet.rateHz)
  const ankletOn = useSystem((s) => s.anklet.connected)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">
          Window · <span className="font-semibold text-slate-700 tabular-nums">{rateHz} Hz</span>
        </span>
        <Segmented label="Data range" options={RANGES} value={range} onChange={setRange} />
      </div>

      {!ankletOn && (
        <div className="rounded-2xl border border-error/20 bg-error/5 p-4 text-sm text-error">
          Anklet disconnected — charts paused. Check the USB cable.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <ImuCard title="Accelerometer" unit="m/s²" lines={ACCEL} samples={samples} range={range} rateHz={rateHz} />
        <ImuCard title="Gyroscope" unit="rad/s" lines={GYRO} samples={samples} range={range} rateHz={rateHz} />
        <FsrCard samples={samples} range={range} />
        <GsrCard samples={gsrSamples} />
      </div>
    </div>
  )
}

function ExpandButton({ expanded, onClick }: { expanded: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={expanded ? 'Collapse chart' : 'Expand chart'}
      className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600">
      {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
    </button>
  )
}

function ImuCard({ title, unit, lines, samples, range, rateHz }: {
  title: string; unit: string; lines: ChartLine[]; samples: SensorSample[]; range: number; rateHz: number
}) {
  const [expanded, setExpanded] = useState(false)
  const last = samples[samples.length - 1]
  return (
    <Card title={`${title} · Anklet`} icon={Activity} action={<ExpandButton expanded={expanded} onClick={() => setExpanded(!expanded)} />}>
      <div className="mb-2 grid grid-cols-3 gap-2">
        {lines.map((l) => (
          <Stat key={String(l.key)} label={l.name} color={l.color} value={last ? (last[l.key] as number).toFixed(2) : '—'} />
        ))}
      </div>
      <SensorChart samples={samples} lines={lines} rangeS={range} height={expanded ? 300 : 170} unit={unit} />
      <div className="mt-2 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
        {lines.map((l) => {
          const mm = minMax(samples, l.key)
          return (
            <div key={String(l.key)} className="tabular-nums">
              <span className="font-semibold text-slate-600">{l.name}</span>{' '}
              {mm ? `${mm[0].toFixed(1)} / ${mm[1].toFixed(1)}` : '—'}
            </div>
          )
        })}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-slate-400">
        <span>min / max · {unit}</span><span>{rateHz} Hz</span>
      </div>
    </Card>
  )
}

function FsrCard({ samples, range }: { samples: SensorSample[]; range: number }) {
  const [expanded, setExpanded] = useState(false)
  const last = samples[samples.length - 1]
  const mm = minMax(samples, 'fsr')
  // Indikator kontak (perkiraan tampilan saja): di atas tengah rentang tekanan jendela ini.
  const span = mm ? mm[1] - mm[0] : 0
  const contact = last && mm && span > 200 ? last.fsr > mm[0] + span / 2 : null

  return (
    <Card title="FSR · Heel Pressure" icon={Footprints} action={<ExpandButton expanded={expanded} onClick={() => setExpanded(!expanded)} />}>
      <div className="mb-2 grid grid-cols-3 gap-2">
        <Stat label="Current" value={last?.fsr ?? '—'} unit="ADC" />
        <Stat label="Peak" value={mm ? mm[1] : '—'} unit="ADC" />
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Contact</div>
          <div className="mt-1.5">
            {contact === null ? <Badge tone="neutral">—</Badge>
              : contact ? <Badge tone="primary">Heel down</Badge> : <Badge tone="neutral">Swing</Badge>}
          </div>
        </div>
      </div>
      <SensorChart
        samples={samples} rangeS={range} height={expanded ? 300 : 150} unit="ADC" decimals={0}
        lines={[{ key: 'fsr', name: 'FSR', color: 'var(--color-secondary)' }]}
      />
      <p className="mt-2 text-[11px] text-slate-400">Contact is a display estimate from the pressure range in this window.</p>
    </Card>
  )
}

function GsrCard({ samples }: { samples: SensorSample[] }) {
  const connected = useSystem((s) => s.wristband.link === 'link_up')
  const valid = samples.filter((s) => s.gsr >= 0)
  const last = valid[valid.length - 1]
  const mm = minMax(valid, 'gsr')

  return (
    <Card title="GSR · Wristband" icon={Droplets}
      action={<Badge tone={connected ? 'success' : 'error'}>{connected ? 'Sensor OK' : 'No signal'}</Badge>}>
      <div className="mb-2 grid grid-cols-3 gap-2">
        <Stat label="Current" value={connected && last ? last.gsr : '—'} unit="ADC" />
        <Stat label="Min" value={mm ? mm[0] : '—'} />
        <Stat label="Max" value={mm ? mm[1] : '—'} />
      </div>
      {valid.length ? (
        <SensorChart samples={valid} rangeS={60} height={150} unit="ADC" decimals={0}
          lines={[{ key: 'gsr', name: 'GSR', color: '#8B5CF6' }]} />
      ) : (
        <div className="grid h-[150px] place-items-center rounded-xl bg-slate-50 text-sm text-slate-400">
          Waiting for wristband…
        </div>
      )}
      <p className="mt-2 text-[11px] text-slate-400">Last 1 minute · updated 20 Hz by wristband</p>
    </Card>
  )
}
