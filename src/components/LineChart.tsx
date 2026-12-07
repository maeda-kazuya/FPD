import { useId, useState } from 'react'
import type { PointerEvent } from 'react'

export interface Series {
  name: string
  color: string
  values: number[]
}

export interface Band {
  from: number
  to: number
  label: string
}

export interface Marker {
  index: number
  label: string
}

interface Props {
  title: string
  /** x 軸の各点のラベル（ツールチップ・表に使う） */
  xLabels: string[]
  /** x 軸に目盛りを打つ点 */
  ticks: number[]
  series: Series[]
  /** 背景に交互の帯を敷く区間（大運など） */
  bands?: Band[]
  /** 縦線で示す点（現在地など） */
  markers?: Marker[]
  /** 注釈を付ける点 */
  notes?: { index: number; text: string }[]
  height?: number
  /** 目盛りの文字（省略時は xLabels） */
  tickLabel?: (index: number) => string
}

const WIDTH = 720
const PAD = { top: 26, right: 16, bottom: 30, left: 34 }

/** 0〜100 の点数の折れ線。十字線つきのツールチップと、表への切り替えを持つ */
export function LineChart({ title, xLabels, ticks, series, bands = [], markers = [], notes = [], height = 260, tickLabel }: Props) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)
  const n = xLabels.length
  const innerW = WIDTH - PAD.left - PAD.right
  const innerH = height - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW)
  const y = (v: number) => PAD.top + (1 - v / 100) * innerH
  const path = (values: number[]) => values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')

  const onMove = (event: PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - rect.left) / rect.width
    setHover(Math.max(0, Math.min(n - 1, Math.round(ratio * (n - 1)))))
  }

  return (
    <figure>
      {series.length > 1 && (
        <ul className="mb-2 flex flex-wrap gap-4 text-xs text-ink" aria-label="凡例">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded" style={{ background: s.color }} aria-hidden="true" />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="-mx-1 overflow-x-auto px-1">
      <div className="relative min-w-[540px]">
        <svg viewBox={`0 0 ${WIDTH} ${height}`} className="w-full touch-pan-y" role="img" aria-labelledby={`${id}-title`}>
          <title id={`${id}-title`}>{title}</title>
          {bands.map((band, i) => (
            <g key={i}>
              <rect
                x={x(band.from)}
                y={PAD.top}
                width={Math.max(0, x(band.to) - x(band.from))}
                height={innerH}
                fill={i % 2 === 0 ? 'rgb(255 255 255 / 0.035)' : 'transparent'}
              />
              <text x={(x(band.from) + x(band.to)) / 2} y={PAD.top - 9} textAnchor="middle" fontSize="12" fontFamily="var(--font-serif)" fill="var(--color-mute)">
                {band.label}
              </text>
            </g>
          ))}
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(v)} y2={y(v)} stroke="rgb(255 255 255 / 0.08)" />
              <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-mute)">
                {v}
              </text>
            </g>
          ))}
          {ticks.map((i) => (
            <text key={i} x={x(i)} y={height - 10} textAnchor="middle" fontSize="11" fill="var(--color-mute)">
              {tickLabel ? tickLabel(i) : xLabels[i]}
            </text>
          ))}
          {markers.map((m) => (
            <g key={m.index}>
              <line x1={x(m.index)} x2={x(m.index)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--color-gold-300)" strokeDasharray="3 3" />
              <text x={x(m.index) + 4} y={PAD.top + 12} fontSize="11" fill="var(--color-gold-200)">
                {m.label}
              </text>
            </g>
          ))}
          {series.map((s) => (
            <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {notes.map((note) => {
            const v = series[0].values[note.index]
            const above = v < 75
            return (
              <g key={note.index}>
                <circle cx={x(note.index)} cy={y(v)} r="4" fill={series[0].color} stroke="var(--color-night-900)" strokeWidth="2" />
                <text x={x(note.index)} y={y(v) + (above ? -10 : 18)} textAnchor="middle" fontSize="11" fill="var(--color-ink)">
                  {note.text}
                </text>
              </g>
            )
          })}
          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="rgb(255 255 255 / 0.4)" />
              {series.map((s) => (
                <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r="4.5" fill={s.color} stroke="var(--color-night-900)" strokeWidth="2" />
              ))}
            </g>
          )}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={innerW}
            height={innerH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 rounded-lg border border-white/15 bg-night-950/95 px-3 py-2 text-xs shadow-lg"
            style={{ left: `${(x(hover) / WIDTH) * 100}%`, transform: `translateX(${x(hover) / WIDTH > 0.6 ? '-105%' : '5%'})` }}
          >
            <div className="text-mute">{xLabels[hover]}</div>
            {series.map((s) => (
              <div key={s.name} className="mt-0.5 flex items-center gap-2">
                <span className="inline-block h-0.5 w-3 rounded" style={{ background: s.color }} aria-hidden="true" />
                <span className="font-serif text-sm font-semibold text-ink tabular-nums">{s.values[hover]}</span>
                {series.length > 1 && <span className="text-mute">{s.name}</span>}
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
      <button type="button" className="mt-2 cursor-pointer text-xs text-gold-300 underline underline-offset-2" onClick={() => setShowTable(!showTable)}>
        {showTable ? '表を閉じる' : '数値を表で見る'}
      </button>
      {showTable && (
        <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-white/10">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-night-800 text-mute">
              <tr>
                <th className="px-2 py-1 text-left font-normal">時期</th>
                {series.map((s) => (
                  <th key={s.name} className="px-2 py-1 text-right font-normal">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {xLabels.map((label, i) => (
                <tr key={label} className="border-t border-white/5">
                  <td className="px-2 py-1">{label}</td>
                  {series.map((s) => (
                    <td key={s.name} className="px-2 py-1 text-right tabular-nums">
                      {s.values[i]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  )
}
