import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { NeedPerson } from '../../components/NeedPerson'
import { PillarChars } from '../../components/Kanshi'
import { ScoreBar, ScoreRing, Stars } from '../../components/Score'
import { ELEMENT_TEXTS } from '../../content/elements'
import {
  CATEGORY_LABELS,
  PERIOD_LABELS,
  PERIOD_NAMES,
  RELATION_NOTES,
  STEM_COMBINE_NOTE,
  VOID_NOTE,
  overallHeadline,
} from '../../content/fortune'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import { STAGE_TEXTS } from '../../content/twelveStages'
import { buildChart } from '../../core/chart'
import { ELEMENTS, TEN_GODS, TWELVE_STAGES } from '../../core/constants'
import { fortuneFor, periodRange } from '../../core/fortune'
import type { DateParts, Period } from '../../core/fortune'
import { DAY_MS } from '../../core/time'
import type { Chart } from '../../core/types'
import { addDays, fromIso, jstDate, sameDate, toIso, todayJst, weekdayOf } from '../../lib/date'
import { personToInput, usePerson } from '../../lib/person'

const PERIODS: Period[] = ['day', 'month', 'year']
const MIN = { year: 1901, month: 1, day: 1 }
const MAX = { year: 2099, month: 12, day: 31 }

const md = (date: DateParts) => `${date.month}/${date.day}`

/** 前後の期間に移るための代表日（節月・干支年は真ん中あたりの日） */
function shifted(period: Period, date: DateParts, direction: 1 | -1): DateParts {
  if (period === 'day') return addDays(date, direction)
  const { startMs, endMs } = periodRange(period, date)
  const margin = period === 'month' ? 15 * DAY_MS : 180 * DAY_MS
  return jstDate(direction === 1 ? endMs + margin : startMs - margin)
}

function periodTitle(period: Period, date: DateParts): string {
  if (period === 'day') return `${date.year}年${date.month}月${date.day}日（${weekdayOf(date)}）`
  const { startMs, endMs } = periodRange(period, date)
  const start = jstDate(startMs)
  const end = jstDate(endMs - DAY_MS)
  return period === 'month'
    ? `${start.year}年 ${md(start)}〜${md(end)}`
    : `${start.year}年（${md(start)}〜翌年 ${md(end)}）`
}

/** その期間を含む前後の流れ（日は 7 日、月は 6 か月、年は 6 年） */
function trend(chart: Chart, period: Period, date: DateParts) {
  const items: { date: DateParts; label: string }[] = []
  let cursor = date
  const count = period === 'day' ? 7 : 6
  for (let i = 0; i < count; i++) {
    const start = jstDate(periodRange(period, cursor).startMs)
    const label = period === 'day' ? `${md(cursor)}（${weekdayOf(cursor)}）` : period === 'month' ? `${md(start)}〜` : `${start.year}年`
    items.push({ date: cursor, label })
    cursor = shifted(period, cursor, 1)
  }
  return items.map((item) => ({ ...item, fortune: fortuneFor(chart, period, item.date) }))
}

export function FortunePage() {
  const person = usePerson()
  const [params, setParams] = useSearchParams()
  const chart = useMemo(() => (person ? buildChart(personToInput(person)) : null), [person])

  // 開いた時点の「今日」を基準にする（描画のたびに時計を読まない）
  const [today] = useState(todayJst)
  const period: Period = PERIODS.find((p) => p === params.get('v')) ?? 'day'
  const on = params.get('on')
  const date = useMemo(() => fromIso(on) ?? today, [on, today])

  const fortune = useMemo(() => (chart ? fortuneFor(chart, period, date) : null), [chart, period, date])
  const upcoming = useMemo(() => (chart ? trend(chart, period, date) : []), [chart, period, date])

  if (!person || !chart || !fortune) return <NeedPerson what="運勢" />

  const go = (nextPeriod: Period, nextDate: DateParts) => {
    const updated = new URLSearchParams(params)
    if (nextPeriod === 'day') updated.delete('v')
    else updated.set('v', nextPeriod)
    if (sameDate(nextDate, today)) updated.delete('on')
    else updated.set('on', toIso(nextDate))
    setParams(updated, { replace: true })
  }

  const isCurrent = periodRange(period, date).startMs === periodRange(period, today).startMs
  const when = isCurrent ? PERIOD_LABELS[period] : { day: 'この日', month: 'この月', year: 'この年' }[period]
  const god = TEN_GOD_TEXTS[fortune.god]
  const lucky = ELEMENT_TEXTS[fortune.luckyElement]
  const previous = shifted(period, date, -1)
  const next = shifted(period, date, 1)
  const inRange = (d: DateParts) => toIso(d) >= toIso(MIN) && toIso(d) <= toIso(MAX)

  const notes = [
    fortune.stemCombine ? STEM_COMBINE_NOTE : null,
    fortune.dayRelation ? RELATION_NOTES[fortune.dayRelation] : null,
    fortune.isVoid ? VOID_NOTE : null,
  ].filter((note) => note !== null)

  return (
    <>
      <section className="card">
        <p className="text-sm text-mute">{person.name ? `${person.name} さんの運勢` : 'あなたの運勢'}</p>
        <div role="tablist" aria-label="運勢の期間" className="mt-3 inline-flex rounded-full border border-white/15 p-1">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={p === period}
              className={`cursor-pointer rounded-full px-5 py-1.5 text-sm transition ${
                p === period ? 'bg-gold-400/25 text-gold-200' : 'text-mute hover:text-gold-200'
              }`}
              onClick={() => go(p, date)}
            >
              {PERIOD_NAMES[p]}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            className="btn-ghost px-3"
            disabled={!inRange(previous)}
            onClick={() => go(period, previous)}
            aria-label="前へ"
          >
            ◀
          </button>
          <div className="text-center">
            <h1 className="font-serif text-xl text-gold-200 sm:text-2xl">{periodTitle(period, date)}</h1>
            <p className="text-sm text-mute">
              <PillarChars stem={fortune.pillar.stem} branch={fortune.pillar.branch} className="text-lg" /> の
              {{ day: '日', month: '月', year: '年' }[period]}
              {!isCurrent && (
                <button
                  type="button"
                  className="ml-3 cursor-pointer text-xs text-gold-300 underline underline-offset-2"
                  onClick={() => go(period, today)}
                >
                  {PERIOD_LABELS[period]}に戻る
                </button>
              )}
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost px-3"
            disabled={!inRange(next)}
            onClick={() => go(period, next)}
            aria-label="次へ"
          >
            ▶
          </button>
        </div>

        <div className="mt-6 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-2">
            <ScoreRing score={fortune.scores.overall} caption="総合運" />
            <Stars score={fortune.scores.overall} className="text-xl" />
          </div>
          <div>
            <h2 className="font-serif text-xl text-gold-200">{overallHeadline(fortune.scores.overall)}</h2>
            <p className="mt-1 text-sm text-mute">
              巡る星：{TEN_GODS[fortune.god]}（{god.keyword}）／十二運：{TWELVE_STAGES[fortune.stage]}
            </p>
            <p className="mt-3 text-sm sm:text-[15px]">
              {god.fortune.overview.replace('{期間}', when)}
              {STAGE_TEXTS[fortune.stage].tone}
            </p>
          </div>
        </div>

        {notes.length > 0 && (
          <ul className="mt-5 space-y-2">
            {notes.map((note) => (
              <li key={note.label} className="rounded-xl border border-gold-400/25 bg-gold-400/[0.06] p-3 text-sm">
                <span className="mr-2 rounded-full bg-gold-400/25 px-2 py-0.5 text-xs text-gold-200">{note.label}</span>
                {note.text}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="heading mb-4">テーマ別の運勢</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {(['work', 'love', 'money'] as const).map((key) => (
            <div key={key}>
              <ScoreBar label={CATEGORY_LABELS[key]} score={fortune.scores[key]} />
              <p className="mt-2 text-sm">{god.fortune[key]}</p>
            </div>
          ))}
          <div>
            <ScoreBar label={CATEGORY_LABELS.health} score={fortune.scores.health} />
            <p className="mt-2 text-sm">
              {fortune.scores.health >= 60
                ? '体調は安定しています。適度に体を動かすと、さらに気の巡りが良くなります。'
                : '疲れが出やすいとき。予定を詰めこまず、睡眠と食事を優先しましょう。'}
            </p>
          </div>
        </div>
        <div className="mt-5 rounded-xl bg-white/[0.04] p-4 text-sm">
          <h3 className="text-xs font-semibold text-gold-300">開運アドバイス</h3>
          <p className="mt-1">{god.fortune.advice}</p>
          <p className="mt-2 text-mute">
            取り入れたい五行：
            <span className="font-serif text-base" style={{ color: lucky.color }}>
              {ELEMENTS[fortune.luckyElement]}
            </span>
            （{lucky.colorName}の色・{lucky.direction}の方角・{lucky.items}）
          </p>
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-4">このあとの流れ</h2>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {upcoming.map((item, i) => (
            <li key={toIso(item.date)}>
              <button
                type="button"
                onClick={() => go(period, item.date)}
                aria-current={i === 0 ? 'true' : undefined}
                className={`w-full cursor-pointer rounded-xl border px-2 py-3 text-center transition hover:border-gold-400/60 ${
                  i === 0 ? 'border-gold-400 bg-gold-400/15' : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <span className="block text-xs text-mute">{item.label}</span>
                <PillarChars stem={item.fortune.pillar.stem} branch={item.fortune.pillar.branch} className="block text-lg" />
                <span className="block font-serif text-2xl text-gold-200 tabular-nums">{item.fortune.scores.overall}</span>
                <Stars score={item.fortune.scores.overall} className="text-[10px]" />
              </button>
            </li>
          ))}
        </ol>
        <p className="hint mt-3">
          月運は節入り（二十四節気）で、年運は立春で切り替わります。日付は日本時間です。
        </p>
      </section>
    </>
  )
}
