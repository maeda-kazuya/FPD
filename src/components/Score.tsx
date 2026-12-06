import { starsOf } from '../core/fortune'

export function Stars({ score, className = '' }: { score: number; className?: string }) {
  const count = starsOf(score)
  return (
    <span className={`tracking-widest ${className}`} role="img" aria-label={`5 段階中 ${count}`}>
      <span className="text-gold-300">{'★'.repeat(count)}</span>
      <span className="text-white/20">{'★'.repeat(5 - count)}</span>
    </span>
  )
}

export function ScoreBar({ label, score, note }: { label: string; score: number; note?: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-ink">
          {label}
          {note && <span className="ml-2 text-xs text-mute">{note}</span>}
        </span>
        <span className="font-serif text-base text-gold-200 tabular-nums">{Math.round(score)}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div
          className="h-full rounded-full bg-linear-to-r from-gold-500 to-gold-200"
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
    </div>
  )
}

/** 円形の点数表示 */
export function ScoreRing({ score, size = 168, caption }: { score: number; size?: number; caption?: string }) {
  const radius = 44
  const length = 2 * Math.PI * radius
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="6" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="var(--color-gold-300)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${(length * score) / 100} ${length}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-5xl leading-none text-gold-200 tabular-nums">{score}</span>
        <span className="mt-1 text-xs text-mute">{caption ?? '点'}</span>
      </div>
    </div>
  )
}
