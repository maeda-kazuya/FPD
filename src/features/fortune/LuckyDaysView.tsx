import { useMemo } from 'react'
import { PillarChars } from '../../components/Kanshi'
import { PURPOSES, PURPOSE_LABELS } from '../../content/fortune'
import type { Analysis } from '../../core/analysis'
import type { DateParts } from '../../core/fortune'
import { luckyDays } from '../../core/luckyDays'
import type { Purpose } from '../../core/luckyDays'
import { weekdayOf } from '../../lib/date'


interface Props {
  analysis: Analysis
  purpose: Purpose
  from: DateParts
  onPurpose: (purpose: Purpose) => void
  onPick: (date: DateParts) => void
}

export function LuckyDaysView({ analysis, purpose, from, onPurpose, onPick }: Props) {
  const days = useMemo(() => luckyDays(analysis, purpose, from, 60, 5), [analysis, purpose, from])
  return (
    <div>
      <h2 className="font-serif text-xl text-gold-200">目的別の吉日</h2>
      <p className="mt-1 text-sm text-mute">
        今日から 60 日のうち、目的に合う日を 5 つ選びました。冲や空亡など、その目的に向かない日はあらかじめ除いています。
      </p>
      <div role="radiogroup" aria-label="目的" className="mt-4 flex flex-wrap gap-2">
        {PURPOSES.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={p === purpose}
            onClick={() => onPurpose(p)}
            className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm transition ${
              p === purpose ? 'border-gold-400 bg-gold-400/20 text-gold-200' : 'border-white/15 text-mute hover:text-gold-200'
            }`}
          >
            {PURPOSE_LABELS[p].name}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-mute">{PURPOSE_LABELS[purpose].lead}に</p>
      {days.length === 0 ? (
        <p className="mt-4 text-sm text-mute">この 60 日には、目的に合う日が見つかりませんでした。</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {days.map(({ date, fortune, reasons }) => (
            <li key={`${date.month}-${date.day}`} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-lg text-gold-200">
                  {date.year}年{date.month}月{date.day}日（{weekdayOf(date)}）
                  <PillarChars stem={fortune.pillar.stem} branch={fortune.pillar.branch} className="ml-2 text-base" />
                </h3>
                <button type="button" className="cursor-pointer text-xs text-gold-300 underline underline-offset-2" onClick={() => onPick(date)}>
                  この日の運勢（総合 {fortune.scores.overall} 点）
                </button>
              </div>
              <ul className="mt-2 list-inside list-disc text-sm">
                {(reasons.length ? reasons : ['運気の流れが穏やかで、目的に向く日']).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
