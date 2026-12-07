import { useMemo } from 'react'
import { TAG_LABELS } from '../../content/fortune'
import type { Analysis } from '../../core/analysis'
import { fortuneFor } from '../../core/fortune'
import type { DateParts, FortuneTag } from '../../core/fortune'
import { sameDate } from '../../lib/date'

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']
/** 印を出す優先順（1 マスに最大 2 つ） */
const TAG_ORDER: FortuneTag[] = ['useful', 'combine', 'tenotsu', 'clash', 'void', 'harmful', 'toka', 'ekiba', 'koen']

interface Props {
  analysis: Analysis
  /** 表示する月（day は無視） */
  month: DateParts
  today: DateParts
  onMonth: (month: DateParts) => void
  onPick: (date: DateParts) => void
}

export function CalendarView({ analysis, month, today, onMonth, onPick }: Props) {
  const days = useMemo(() => {
    const count = new Date(Date.UTC(month.year, month.month, 0)).getUTCDate()
    return Array.from({ length: count }, (_, i) => {
      const date = { year: month.year, month: month.month, day: i + 1 }
      return { date, fortune: fortuneFor(analysis, 'day', date) }
    })
  }, [analysis, month.year, month.month])

  const offset = new Date(Date.UTC(month.year, month.month - 1, 1)).getUTCDay()
  const shift = (delta: number) => {
    const d = new Date(Date.UTC(month.year, month.month - 1 + delta, 1))
    onMonth({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: 1 })
  }
  const best = [...days].sort((a, b) => b.fortune.scores.overall - a.fortune.scores.overall).slice(0, 3)

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn-ghost px-3" onClick={() => shift(-1)} disabled={month.year <= 1901 && month.month <= 1} aria-label="前の月">
          ◀
        </button>
        <h2 className="text-center font-serif text-xl text-gold-200">
          {month.year}年{month.month}月<span className="hidden sm:inline">の運気カレンダー</span>
        </h2>
        <button type="button" className="btn-ghost px-3" onClick={() => shift(1)} disabled={month.year >= 2099 && month.month >= 12} aria-label="次の月">
          ▶
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-mute">数字は日運の総合点。色が濃いほど好調です。日付を押すと、その日の詳しい運勢を表示します。</p>

      <div role="grid" aria-label={`${month.year}年${month.month}月の運気`} className="mt-4 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w, i) => (
          <div key={w} role="columnheader" className={`pb-1 text-xs ${i === 0 ? 'text-rose-300/80' : i === 6 ? 'text-sky-300/80' : 'text-mute'}`}>
            {w}
          </div>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <div key={`blank-${i}`} aria-hidden="true" />
        ))}
        {days.map(({ date, fortune }) => {
          const score = fortune.scores.overall
          const alpha = Math.max(0.04, Math.min(0.55, (score - 30) / 90))
          const marks = TAG_ORDER.filter((t) => fortune.tags.includes(t)).slice(0, 2)
          const isToday = sameDate(date, today)
          const label = `${date.month}月${date.day}日 総合 ${score} 点${marks.length ? `・${marks.map((m) => TAG_LABELS[m].name).join('・')}` : ''}`
          return (
            <button
              key={date.day}
              type="button"
              role="gridcell"
              title={label}
              aria-label={label}
              onClick={() => onPick(date)}
              className={`flex min-h-16 cursor-pointer flex-col items-center rounded-lg border px-0.5 py-1 transition hover:border-gold-300 sm:min-h-20 ${
                isToday ? 'border-gold-300' : 'border-transparent'
              }`}
              style={{ backgroundColor: `rgb(220 184 102 / ${alpha})` }}
            >
              <span className={`text-[11px] ${isToday ? 'font-semibold text-gold-200' : 'text-mute'}`}>{date.day}</span>
              <span className="font-serif text-base text-ink tabular-nums sm:text-lg">{score}</span>
              <span className="flex gap-0.5 text-[10px] leading-none text-gold-200 sm:text-[11px]">
                {marks.map((m) => (
                  <span key={m} className="rounded-sm bg-night-950/60 px-0.5 py-px">
                    {TAG_LABELS[m].mark}
                  </span>
                ))}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-mute" aria-hidden="true">
        <span>不調</span>
        <span className="h-2 w-32 rounded-full" style={{ background: 'linear-gradient(to right, rgb(220 184 102 / 0.04), rgb(220 184 102 / 0.55))' }} />
        <span>好調</span>
      </div>
      <dl className="mt-3 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
        {TAG_ORDER.map((t) => (
          <div key={t} className="flex gap-2">
            <dt className="shrink-0">
              <span className="rounded-sm bg-night-950/60 px-1 text-gold-200">{TAG_LABELS[t].mark}</span> {TAG_LABELS[t].name}
            </dt>
            <dd className="text-mute">{TAG_LABELS[t].text}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 rounded-xl bg-white/[0.04] p-4 text-sm">
        <h3 className="text-xs font-semibold text-gold-300">この月の好調日</h3>
        <ul className="mt-1 flex flex-wrap gap-2">
          {best.map(({ date, fortune }) => (
            <li key={date.day}>
              <button type="button" className="btn-ghost px-3 py-1 text-sm" onClick={() => onPick(date)}>
                {date.month}/{date.day}（{fortune.scores.overall}点）
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
