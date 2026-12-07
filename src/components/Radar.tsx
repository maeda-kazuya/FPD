const SIZE = 260
const CENTER = SIZE / 2
const RADIUS = 86

const point = (index: number, count: number, ratio: number) => {
  const angle = (-90 + (index * 360) / count) * (Math.PI / 180)
  return [CENTER + Math.cos(angle) * RADIUS * ratio, CENTER + Math.sin(angle) * RADIUS * ratio] as const
}

interface Props {
  labels: readonly string[]
  /** 割合（合計 1） */
  shares: number[]
  /** 軸ラベルの色（省略時は金） */
  colors?: string[]
  title: string
}

/** 割合を表すレーダー。いちばん大きい値が外周に届くよう拡大する */
export function Radar({ labels, shares, colors, title }: Props) {
  const count = labels.length
  const scale = Math.max(...shares, 0.3)
  const polygon = (ratios: number[]) => ratios.map((r, i) => point(i, count, r).join(',')).join(' ')
  const summary = labels.map((name, i) => `${name} ${Math.round(shares[i] * 100)}%`).join('、')
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto w-full max-w-[280px]" role="img" aria-label={`${title}: ${summary}`}>
      {[1 / 3, 2 / 3, 1].map((ratio) => (
        <polygon key={ratio} points={polygon(Array(count).fill(ratio))} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth="1" />
      ))}
      {labels.map((_, i) => {
        const [x, y] = point(i, count, 1)
        return <line key={i} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="rgb(255 255 255 / 0.1)" strokeWidth="1" />
      })}
      <polygon
        points={polygon(shares.map((s) => s / scale))}
        fill="rgb(236 210 150 / 0.22)"
        stroke="var(--color-gold-300)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {labels.map((name, i) => {
        const [x, y] = point(i, count, shares[i] / scale)
        const [lx, ly] = point(i, count, 1.27)
        const color = colors?.[i] ?? 'var(--color-gold-200)'
        return (
          <g key={name}>
            <circle cx={x} cy={y} r="4" fill={colors?.[i] ?? 'var(--color-gold-300)'} stroke="var(--color-night-900)" strokeWidth="2" />
            <text x={lx} y={ly - 3} textAnchor="middle" fontSize={name.length > 1 ? 14 : 19} fontFamily="var(--font-serif)" fill={color}>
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
