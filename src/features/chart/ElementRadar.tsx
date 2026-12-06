import { ELEMENT_TEXTS } from '../../content/elements'
import { ELEMENTS } from '../../core/constants'
import { elementShares } from '../../core/elements'

const SIZE = 260
const CENTER = SIZE / 2
const RADIUS = 86

/** 木を頂点に、相生の順（木→火→土→金→水）で時計回りに並べる */
const point = (index: number, ratio: number) => {
  const angle = (-90 + index * 72) * (Math.PI / 180)
  return [CENTER + Math.cos(angle) * RADIUS * ratio, CENTER + Math.sin(angle) * RADIUS * ratio] as const
}

const polygon = (ratios: number[]) => ratios.map((r, i) => point(i, r).join(',')).join(' ')

export function ElementRadar({ scores }: { scores: number[] }) {
  const shares = elementShares(scores)
  // いちばん多い五行が外周に届くよう拡大する（ただし均等なときに膨らみすぎないよう下限を置く）
  const scale = Math.max(...shares, 0.3)
  const summary = ELEMENTS.map((name, i) => `${name} ${Math.round(shares[i] * 100)}%`).join('、')

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto w-full max-w-[280px]" role="img" aria-label={`五行バランス: ${summary}`}>
      {[1 / 3, 2 / 3, 1].map((ratio) => (
        <polygon
          key={ratio}
          points={polygon([ratio, ratio, ratio, ratio, ratio])}
          fill="none"
          stroke="rgb(255 255 255 / 0.14)"
          strokeWidth="1"
        />
      ))}
      {ELEMENTS.map((_, i) => {
        const [x, y] = point(i, 1)
        return <line key={i} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="rgb(255 255 255 / 0.1)" strokeWidth="1" />
      })}
      <polygon
        points={polygon(shares.map((s) => s / scale))}
        fill="rgb(236 210 150 / 0.22)"
        stroke="var(--color-gold-300)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {ELEMENTS.map((name, i) => {
        const [x, y] = point(i, shares[i] / scale)
        const [lx, ly] = point(i, 1.27)
        return (
          <g key={name}>
            <circle cx={x} cy={y} r="4" fill={ELEMENT_TEXTS[i].color} stroke="var(--color-night-900)" strokeWidth="1.5" />
            <text x={lx} y={ly - 3} textAnchor="middle" fontSize="19" fontFamily="var(--font-serif)" fill={ELEMENT_TEXTS[i].color}>
              {name}
            </text>
            <text x={lx} y={ly + 13} textAnchor="middle" fontSize="11" fill="var(--color-mute)">
              {Math.round(shares[i] * 100)}%
            </text>
          </g>
        )
      })}
    </svg>
  )
}
