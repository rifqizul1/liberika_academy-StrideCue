import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { Level } from '../data/diagnostics'

export type Tone = 'success' | 'warning' | 'error' | 'neutral' | 'primary'

export const levelTone: Record<Level, Tone> = { normal: 'success', warning: 'warning', error: 'error' }
export const levelText: Record<Level, string> = { normal: 'Normal', warning: 'Warning', error: 'Error' }

const toneClass: Record<Tone, string> = {
  success: 'bg-success/10 text-success ring-success/20',
  warning: 'bg-warning/15 text-amber-700 ring-warning/30',
  error: 'bg-error/10 text-error ring-error/20',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-200',
  primary: 'bg-primary/10 text-primary ring-primary/20',
}
const dotClass: Record<Tone, string> = {
  success: 'bg-success', warning: 'bg-warning', error: 'bg-error', neutral: 'bg-slate-400', primary: 'bg-primary',
}

export function Badge({ tone, children, dot = true }: { tone: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${toneClass[tone]}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotClass[tone]}`} />}
      {children}
    </span>
  )
}

export function Card({
  title, icon: Icon, action, children, className = '',
}: { title?: string; icon?: LucideIcon; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgb(15_23_42/0.04),0_4px_12px_rgb(15_23_42/0.03)] ${className}`}>
      {(title || action) && (
        <header className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            {Icon && (
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon size={16} strokeWidth={2.2} />
              </span>
            )}
            {title}
          </h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

/** Baris label–nilai ringkas di dalam kartu. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-sm [&:not(:last-child)]:border-b [&:not(:last-child)]:border-slate-100">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800 tabular-nums text-right">{children}</span>
    </div>
  )
}

/** Angka besar dengan label kecil. */
export function Stat({ label, value, unit, color }: { label: string; value: ReactNode; unit?: string; color?: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
        {label}
      </div>
      <div className="mt-0.5 truncate text-lg font-semibold text-slate-900 tabular-nums">
        {value}
        {unit && <span className="ml-1 text-xs font-medium text-slate-400">{unit}</span>}
      </div>
    </div>
  )
}

export function Segmented<T extends string | number>({
  options, value, onChange, label,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl bg-slate-100 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-w-11 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            o.value === value ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

export function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB')
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
