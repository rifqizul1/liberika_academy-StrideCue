import { useState, type ReactNode } from 'react'
import { Activity, LayoutDashboard, Settings, Stethoscope, Vibrate, Disc, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { simulation, useNow, useSystem } from '../data/store'
import { systemConnection } from './status'
import { Badge } from './ui'

export type PageId = 'overview' | 'monitoring' | 'cue' | 'recording' | 'diagnostics'

export const NAV: { id: PageId; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'monitoring', label: 'Monitoring', icon: Activity },
  { id: 'cue', label: 'Cue', icon: Vibrate },
  { id: 'recording', label: 'Recording', icon: Disc },
  { id: 'diagnostics', label: 'Diagnostics', icon: Stethoscope },
]

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#2563EB" />
        <path d="M5 17h5l2.5-6 4 11 3-8 2 3H27" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && (
        <span className="text-[17px] font-bold tracking-tight text-slate-900">
          Stride<span className="text-primary">Cue</span>
        </span>
      )}
    </div>
  )
}

function ConnectionPill() {
  const now = useNow(1000)
  const anklet = useSystem((s) => s.anklet)
  const wristband = useSystem((s) => s.wristband)
  const last = useSystem((s) => s.lastReceivedAt)
  const c = systemConnection(anklet, wristband, last, now)
  return <span title={c.detail}><Badge tone={c.tone}>{c.label}</Badge></span>
}

function Clock() {
  const now = useNow(1000)
  const d = new Date(now)
  return (
    <div className="text-right leading-tight">
      <div className="text-sm font-semibold text-slate-800 tabular-nums">{d.toLocaleTimeString('en-GB')}</div>
      <div className="text-[11px] text-slate-400">
        {d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
      </div>
    </div>
  )
}

function SettingsSheet({ onClose }: { onClose: () => void }) {
  const anklet = useSystem((s) => s.anklet.connected)
  const wristband = useSystem((s) => s.wristband.connected)
  const [faults, setFaults] = useState(() => simulation?.getFaults())

  const toggleFault = (f: 'fsrFlatline' | 'imuSaturation' | 'dropSamples') => {
    if (!simulation || !faults) return
    simulation.setFault(f, !faults[f])
    setFaults(simulation.getFaults())
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 md:items-center" onClick={onClose}>
      <div
        role="dialog" aria-modal="true" aria-label="Settings"
        className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Settings</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Data source</span><span className="font-medium">{simulation ? 'Simulation (dummy data)' : 'Local backend'}</span></div>
          <div className="mt-1 flex justify-between"><span className="text-slate-500">Backend</span><span className="font-medium">localhost · FastAPI (planned)</span></div>
        </div>

        {simulation && faults && (
          <>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Simulate devices</h3>
            <Toggle label="Anklet connected" on={anklet} onChange={() => simulation!.setConnected('anklet', !anklet)} />
            <Toggle label="Wristband connected" on={wristband} onChange={() => simulation!.setConnected('wristband', !wristband)} />
            <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Simulate faults</h3>
            <Toggle label="Drop samples (missed ticks)" on={faults.dropSamples} onChange={() => toggleFault('dropSamples')} />
            <Toggle label="FSR flatline" on={faults.fsrFlatline} onChange={() => toggleFault('fsrFlatline')} />
            <Toggle label="IMU saturation" on={faults.imuSaturation} onChange={() => toggleFault('imuSaturation')} />
          </>
        )}
      </div>
    </div>
  )
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between py-2.5 text-sm">
      <span className="text-slate-700">{label}</span>
      <button
        role="switch" aria-checked={on} onClick={onChange}
        className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-primary' : 'bg-slate-300'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </label>
  )
}

export function AppShell({ page, onNavigate, children }: { page: PageId; onNavigate: (p: PageId) => void; children: ReactNode }) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const current = NAV.find((n) => n.id === page)!

  return (
    <div className="min-h-full md:flex">
      {/* Sidebar: tablet & desktop */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 md:flex">
        <Logo />
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id} onClick={() => onNavigate(id)} aria-current={id === page ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                id === page ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon size={19} strokeWidth={2} /> {label}
            </button>
          ))}
        </nav>
        <p className="mt-auto text-[11px] leading-relaxed text-slate-400">
          Research prototype · not a medical device
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-canvas/90 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur md:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="md:hidden"><Logo /></div>
            <h1 className="hidden text-xl font-bold tracking-tight md:block">{current.label}</h1>
            <div className="flex items-center gap-3">
              <ConnectionPill />
              <div className="hidden sm:block"><Clock /></div>
              <button
                onClick={() => setSettingsOpen(true)} aria-label="Settings"
                className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <Settings size={19} />
              </button>
            </div>
          </div>
          <div className="mt-3 flex items-end justify-between md:hidden">
            <h1 className="text-[22px] font-bold tracking-tight">{current.label}</h1>
            <div className="sm:hidden"><Clock /></div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-28 md:px-8 md:pb-10">{children}</main>
      </div>

      {/* Bottom navigation: smartphone */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = id === page
            return (
              <button
                key={id} onClick={() => onNavigate(id)} aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold ${active ? 'text-primary' : 'text-slate-400'}`}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />}
                <Icon size={22} strokeWidth={active ? 2.3 : 1.9} />
                {label}
              </button>
            )
          })}
        </div>
      </nav>

      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}
