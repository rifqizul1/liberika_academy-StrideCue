import { CircleCheck, CircleX, ShieldCheck, TriangleExclamationPoint } from 'lucide-react'
import { source, useNow, useSystem } from '../data/store'
import { computeDiagnostics, type Level } from '../data/diagnostics'
import { Badge, Card, levelText, levelTone } from '../components/ui'

const WINDOW_S = 5

const summaryStyle: Record<Level, { box: string; icon: typeof CircleCheck }> = {
  normal: { box: 'bg-success/10 text-success ring-success/20', icon: CircleCheck },
  warning: { box: 'bg-warning/10 text-amber-700 ring-warning/30', icon: TriangleExclamationPoint },
  error: { box: 'bg-error/10 text-error ring-error/20', icon: CircleX },
}

export function Diagnostics() {
  const now = useNow(500)
  const state = useSystem((s) => s)
  const { items, summary } = computeDiagnostics(state, source.getSamples(WINDOW_S), now)
  const style = summaryStyle[summary.level]
  const SummaryIcon = style.icon
  const counts = { normal: 0, warning: 0, error: 0 }
  items.forEach((i) => counts[i.level]++)

  return (
    <div className="space-y-4">
      <Card title="Diagnostic Summary" icon={ShieldCheck}>
        <div className={`flex gap-3 rounded-xl p-3 ring-1 ${style.box}`}>
          <SummaryIcon size={22} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-bold">{summary.title}</div>
            <div className="text-sm opacity-90">{summary.message}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {(['normal', 'warning', 'error'] as Level[]).map((l) => (
            <div key={l} className="rounded-xl bg-slate-50 py-2">
              <div className="text-xl font-bold tabular-nums text-slate-900">{counts[l]}</div>
              <div className="text-[11px] text-slate-500">{levelText[l]}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-slate-400">
          Based on the last {WINDOW_S} s of data. Limits match the dataset quality check (prepare_dataset.py).
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {items.map((i) => (
          <div key={i.key} className={`flex flex-col rounded-2xl border bg-white p-3.5 shadow-[0_1px_3px_rgb(15_23_42/0.04)] ${
            i.level === 'error' ? 'border-error/30' : i.level === 'warning' ? 'border-warning/40' : 'border-slate-200/80'
          }`}>
            <div className="flex items-start justify-between gap-2">
              <span className={`truncate text-[11px] font-medium text-slate-500 ${/^[a-z_]+$/.test(i.title) ? 'font-mono' : ''}`} title={i.title}>{i.title}</span>
            </div>
            <div className="mt-1.5 break-words text-lg font-bold leading-tight text-slate-900 tabular-nums">{i.value}</div>
            <div className="mt-1 flex-1 text-[11px] leading-snug text-slate-400">{i.detail}</div>
            <div className="mt-2"><Badge tone={levelTone[i.level]}>{levelText[i.level]}</Badge></div>
          </div>
        ))}
      </div>
    </div>
  )
}
