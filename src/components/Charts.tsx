import { useState } from 'react'

/** Single-series vertical bar chart with hover tooltip. */
export function DailyBars({ data, label }: { data: { key: string; short: string; value: number; sub?: string }[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...data.map((d) => d.value))
  const W = 600
  const H = 180
  const pad = { l: 28, r: 8, t: 12, b: 24 }
  const bw = (W - pad.l - pad.r) / data.length
  const ticks = [0, Math.ceil(max / 2), max]
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max)
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--gv-line)" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={10} fill="var(--gv-muted)">
              {t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.l + i * bw
          const h = H - pad.b - y(d.value)
          return (
            <g key={d.key} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              <rect x={x} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent" />
              {d.value > 0 && <rect x={x + bw * 0.2} y={y(d.value)} width={bw * 0.6} height={Math.max(2, h)} rx={4} fill="var(--gv-accent)" opacity={hover === null || hover === i ? 1 : 0.45} />}
              {(i % 2 === 0 || data.length <= 8) && (
                <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize={10} fill="var(--gv-muted)">
                  {d.short}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-line bg-bg2 px-2.5 py-1.5 text-xs shadow-xl"
          style={{ left: `${((pad.l + hover * bw + bw / 2) / W) * 100}%` }}
        >
          <div className="font-semibold">{data[hover].key}</div>
          <div className="text-muted">
            {data[hover].value} Partien{data[hover].sub ? ` · ${data[hover].sub}` : ''}
          </div>
        </div>
      )}
    </div>
  )
}

/** Ranked horizontal bars with direct value labels. */
export function RankBars({ items, format }: { items: { label: string; value: number }[]; format?: (v: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.label} className="group" title={`${it.label}: ${format ? format(it.value) : it.value}`}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="truncate">{it.label}</span>
            <span className="tabular text-muted">{format ? format(it.value) : it.value}</span>
          </div>
          <div className="h-2 rounded-full bg-[color-mix(in_srgb,var(--gv-fg)_7%,transparent)]">
            <div className="h-full rounded-full bg-accent transition-all group-hover:brightness-125" style={{ width: `${(it.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
