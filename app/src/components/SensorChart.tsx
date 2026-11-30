import { memo } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SensorSample } from '../data/types'

export interface ChartLine {
  key: keyof SensorSample
  name: string
  color: string
}

const MAX_POINTS = 240 // batasi titik agar ringan di HP

type Point = { t: number } & Partial<Record<keyof SensorSample, number>>

/** Ubah sampel menjadi titik grafik: t = detik relatif ke sampel terbaru (≤ 0). */
export function toPoints(samples: SensorSample[], keys: (keyof SensorSample)[]): Point[] {
  if (!samples.length) return []
  const stride = Math.max(1, Math.ceil(samples.length / MAX_POINTS))
  const tEnd = samples[samples.length - 1].receivedAt
  const out: Point[] = []
  for (let i = samples.length - 1; i >= 0; i -= stride) {
    const s = samples[i]
    const p: Point = { t: (s.receivedAt - tEnd) / 1000 }
    for (const k of keys) p[k] = s[k] as number
    out.push(p)
  }
  return out.reverse()
}

export const SensorChart = memo(function SensorChart({
  samples, lines, rangeS, height, unit, decimals = 2,
}: { samples: SensorSample[]; lines: ChartLine[]; rangeS: number; height: number; unit: string; decimals?: number }) {
  const data = toPoints(samples, lines.map((l) => l.key))
  return (
    <div style={{ height }} className="-mx-1">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid stroke="#EEF2F7" vertical={false} />
          <XAxis
            dataKey="t" type="number" domain={[-rangeS, 0]} allowDataOverflow
            ticks={[-rangeS, -rangeS / 2, 0]} tickFormatter={(v: number) => (v === 0 ? 'now' : `${v}s`)}
            tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false}
          />
          <YAxis
            width={44} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false}
            domain={['auto', 'auto']} tickFormatter={(v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1))}
          />
          <Tooltip
            isAnimationActive={false}
            contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12, boxShadow: '0 4px 12px rgb(15 23 42 / 0.08)' }}
            labelFormatter={(v) => `${Number(v).toFixed(2)} s`}
            formatter={(v, name) => [`${Number(v).toFixed(decimals)} ${unit}`, name]}
          />
          {lines.map((l) => (
            <Line
              key={String(l.key)} dataKey={l.key as string} name={l.name} stroke={l.color}
              strokeWidth={1.8} dot={false} isAnimationActive={false} type="monotone"
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
})

export function minMax(samples: SensorSample[], key: keyof SensorSample): [number, number] | null {
  if (!samples.length) return null
  let lo = Infinity, hi = -Infinity
  for (const s of samples) {
    const v = s[key] as number
    if (v < lo) lo = v
    if (v > hi) hi = v
  }
  return [lo, hi]
}
