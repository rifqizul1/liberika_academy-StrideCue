import { useEffect, useState, type ReactNode } from 'react'
import { Minus, Play, Plus, SlidersHorizontal, Square, Timer, TriangleExclamationPoint, Vibrate } from 'lucide-react'
import { source, useNow, useSystem } from '../data/store'
import {
  CUE_MAX_BPM, CUE_MAX_DURATION_MS, CUE_MIN_BPM, CUE_MIN_PULSE_MS, maxPulseMs,
} from '../data/constants'
import { Badge, Card } from '../components/ui'

const WARN_REMAINING_MS = 5000

export function Cue() {
  const cue = useSystem((s) => s.cue)
  const wristUp = useSystem((s) => s.wristband.link === 'link_up')
  const now = useNow(cue.active ? 100 : 1000)
  const remaining = cue.active && cue.startedAt !== null ? Math.max(0, CUE_MAX_DURATION_MS - (now - cue.startedAt)) : CUE_MAX_DURATION_MS

  return (
    <div className={`grid gap-4 md:grid-cols-2 ${cue.active ? 'pb-24 md:pb-0' : ''}`}>
      <Card className="md:row-span-2">
        <div className="flex items-center justify-between">
          <Badge tone={cue.active ? 'primary' : 'neutral'}>{cue.active ? 'Cue Active' : 'Cue Inactive'}</Badge>
          <Badge tone={cue.motorOn ? 'success' : 'neutral'}>Motor {cue.motorOn ? 'ON' : 'OFF'}</Badge>
        </div>

        <VibrationVisual motorOn={cue.motorOn} active={cue.active} bpm={cue.bpm} />

        <Countdown remaining={remaining} active={cue.active} />

        {!wristUp && (
          <div className="mt-4 flex gap-2 rounded-xl bg-warning/10 p-3 text-sm text-amber-800">
            <TriangleExclamationPoint size={18} className="mt-0.5 shrink-0" />
            Wristband not connected — the cue will be sent but the motor will not vibrate.
          </div>
        )}

        {/* Desktop/tablet: tombol di dalam kartu. Smartphone: STOP menempel di atas navigasi. */}
        <div className="mt-5">
          {cue.active ? (
            <StopButton className="hidden md:flex" />
          ) : (
            <button
              onClick={() => source.startCue()}
              className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold tracking-wide text-white shadow-lg shadow-primary/25 transition active:scale-[0.98] hover:bg-primary-dark"
            >
              <Play size={20} fill="currentColor" /> START CUE
            </button>
          )}
        </div>
      </Card>

      <CueParameters bpm={cue.bpm} pulseMs={cue.pulseMs} />

      <Card title="About the cue" icon={Timer}>
        <ul className="space-y-1.5 text-sm text-slate-600">
          <li>• Rhythm is generated on the wristband, so radio delay does not affect timing.</li>
          <li>• The cue stops automatically after {CUE_MAX_DURATION_MS / 1000} s.</li>
          <li>• The motor indicator follows the <code className="rounded bg-slate-100 px-1 text-xs">motor</code> column reported by the device.</li>
        </ul>
      </Card>

      {cue.active && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
          <StopButton className="flex" />
        </div>
      )}
    </div>
  )
}

function StopButton({ className }: { className: string }) {
  return (
    <button
      onClick={() => source.stopCue()}
      className={`h-16 w-full items-center justify-center gap-2 rounded-2xl bg-error text-base font-bold tracking-wide text-white shadow-lg shadow-error/25 transition active:scale-[0.98] hover:bg-red-700 ${className}`}
    >
      <Square size={18} fill="currentColor" /> STOP CUE
    </button>
  )
}

function VibrationVisual({ motorOn, active, bpm }: { motorOn: boolean; active: boolean; bpm: number }) {
  // Setiap kali motor berubah ON (laporan perangkat), picu ulang animasi denyut.
  const [pulse, setPulse] = useState(0)
  useEffect(() => {
    if (motorOn) setPulse((p) => p + 1)
  }, [motorOn])

  return (
    <div className="relative mx-auto my-6 grid h-44 w-44 place-items-center">
      {active && pulse > 0 && (
        <>
          <span key={`a${pulse}`} className="vib-ring absolute inset-6 rounded-full bg-primary/40" />
          <span key={`b${pulse}`} className="vib-ring absolute inset-6 rounded-full border-4 border-secondary/50 [animation-delay:120ms]" />
        </>
      )}
      <div className={`absolute inset-6 rounded-full transition-colors duration-100 ${motorOn ? 'bg-primary' : active ? 'bg-primary/15' : 'bg-slate-100'}`} />
      <div className={`relative flex flex-col items-center ${motorOn ? 'text-white' : active ? 'text-primary' : 'text-slate-400'}`}>
        <Vibrate size={30} />
        <span className="mt-1 text-3xl font-bold tabular-nums">{bpm}</span>
        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-80">BPM</span>
      </div>
    </div>
  )
}

function Countdown({ remaining, active }: { remaining: number; active: boolean }) {
  const frac = remaining / CUE_MAX_DURATION_MS
  const warn = active && remaining <= WARN_REMAINING_MS
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">
          <Timer size={13} /> Auto-stop
        </span>
        <span className={`text-2xl font-bold tabular-nums ${warn ? 'text-error' : active ? 'text-slate-900' : 'text-slate-300'}`}>
          {(remaining / 1000).toFixed(1)}<span className="ml-0.5 text-sm font-semibold">s</span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-[width] duration-100 ease-linear ${warn ? 'bg-error' : 'bg-primary'}`}
          style={{ width: `${(active ? frac : 1) * 100}%` }}
        />
      </div>
      {warn && <p className="mt-1.5 text-xs font-semibold text-error">Cue ending soon</p>}
    </div>
  )
}

function CueParameters({ bpm, pulseMs }: { bpm: number; pulseMs: number }) {
  const periodMs = Math.round(60_000 / bpm)
  const maxPulse = maxPulseMs(bpm)
  const fill = ((bpm - CUE_MIN_BPM) / (CUE_MAX_BPM - CUE_MIN_BPM)) * 100

  return (
    <Card title="Cue Parameters" icon={SlidersHorizontal}>
      <div className="flex items-baseline justify-between">
        <label htmlFor="bpm" className="text-sm font-medium text-slate-600">Tempo</label>
        <span className="text-2xl font-bold tabular-nums text-slate-900">{bpm}<span className="ml-1 text-sm font-semibold text-slate-400">BPM</span></span>
      </div>
      <input
        id="bpm" type="range" className="slider mt-3 w-full" min={CUE_MIN_BPM} max={CUE_MAX_BPM} step={5} value={bpm}
        style={{ ['--fill' as string]: `${fill}%` }}
        onChange={(e) => source.setBpm(Number(e.target.value))}
      />
      <div className="mt-1 flex justify-between text-[11px] text-slate-400 tabular-nums">
        <span>{CUE_MIN_BPM}</span><span>{CUE_MAX_BPM}</span>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <div>
          <label htmlFor="pulse" className="text-sm font-medium text-slate-600">Pulse Width</label>
          <div className="text-[11px] text-slate-400 tabular-nums">{CUE_MIN_PULSE_MS}–{maxPulse} ms</div>
        </div>
        <div className="flex items-center gap-2">
          <StepButton label="Decrease pulse width" onClick={() => source.setPulseMs(pulseMs - 10)} disabled={pulseMs <= CUE_MIN_PULSE_MS}><Minus size={18} /></StepButton>
          <div className="relative">
            <input
              id="pulse" type="number" inputMode="numeric" min={CUE_MIN_PULSE_MS} max={maxPulse} step={10}
              value={pulseMs}
              onChange={(e) => e.target.value && source.setPulseMs(Number(e.target.value))}
              className="h-11 w-24 rounded-xl border border-slate-200 bg-white pr-8 text-center text-lg font-semibold tabular-nums outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">ms</span>
          </div>
          <StepButton label="Increase pulse width" onClick={() => source.setPulseMs(pulseMs + 10)} disabled={pulseMs >= maxPulse}><Plus size={18} /></StepButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 py-2">
          <div className="text-[11px] text-slate-400">Beat period</div>
          <div className="text-sm font-semibold tabular-nums">{periodMs} ms</div>
        </div>
        <div className="rounded-xl bg-slate-50 py-2">
          <div className="text-[11px] text-slate-400">Motor on</div>
          <div className="text-sm font-semibold tabular-nums">{Math.round((pulseMs / periodMs) * 100)}%</div>
        </div>
      </div>
    </Card>
  )
}

function StepButton({ children, onClick, disabled, label }: { children: ReactNode; onClick: () => void; disabled: boolean; label: string }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label}
      className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 active:scale-95 disabled:opacity-40">
      {children}
    </button>
  )
}
