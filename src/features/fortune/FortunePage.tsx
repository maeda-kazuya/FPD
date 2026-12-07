import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { EvidenceList } from '../../components/Evidence'
import { NeedPerson } from '../../components/NeedPerson'
import { PillarChars } from '../../components/Kanshi'
import { ScoreBar, ScoreRing, Stars } from '../../components/Score'
import { ELEMENT_TEXTS } from '../../content/elements'
import {
  CATEGORY_LABELS,
  DAIUN_OVERLAP_NOTES,
  PERIOD_LABELS,
  PERIOD_NAMES,
  PURPOSES,
  RELATION_NOTES,
  STEM_COMBINE_NOTE,
  VOID_NOTE,
  overallHeadline,
  yojinNote,
} from '../../content/fortune'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import { STAGE_TEXTS } from '../../content/twelveStages'
import type { Analysis } from '../../core/analysis'
import { ELEMENTS, TEN_GODS, TWELVE_STAGES, pillarName, tenGod } from '../../core/constants'
import { fortuneFor, periodRange } from '../../core/fortune'
import type { DateParts, Fortune, Period } from '../../core/fortune'
import type { Purpose } from '../../core/luckyDays'
import { DAY_MS } from '../../core/time'
import { addDays, fromIso, jstDate, sameDate, toIso, todayJst, weekdayOf } from '../../lib/date'
import { usePerson } from '../../lib/person'
import { useAnalysis } from '../../lib/useAnalysis'
import { CalendarView } from './CalendarView'
import { LuckyDaysView } from './LuckyDaysView'

const PERIODS: Period[] = ['day', 'month', 'year']
type View = Period | 'calendar' | 'lucky'
const VIEWS: View[] = ['day', 'month', 'year', 'calendar', 'lucky']
const VIEW_NAMES: Record<View, string> = { ...PERIOD_NAMES, calendar: 'カレンダー', lucky: '吉日' }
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
function trend(analysis: Analysis, period: Period, date: DateParts) {
  const items: { date: DateParts; label: string }[] = []
  let cursor = date
  const count = period === 'day' ? 7 : 6
  for (let i = 0; i < count; i++) {
    const start = jstDate(periodRange(period, cursor).startMs)
    const label = period === 'day' ? `${md(cursor)}（${weekdayOf(cursor)}）` : period === 'month' ? `${md(start)}〜` : `${start.year}年`
    items.push({ date: cursor, label })
    cursor = shifted(period, cursor, 1)
  }
  return items.map((item) => ({ ...item, fortune: fortuneFor(analysis, period, item.date) }))
}

/** 点数の内訳。基準 60 点からの加減を横棒で示す */
function Factors({ fortune }: { fortune: Fortune }) {
  const max = Math.max(8, ...fortune.factors.map((f) => Math.abs(f.delta)))
  return (
    <details className="group mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
      <summary className="cursor-pointer list-none text-gold-300 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="mr-1 inline-block transition group-open:rotate-90">
          ▸
        </span>
        なぜ {fortune.scores.overall} 点？（点数の内訳）
      </summary>
      <table className="mt-3 w-full text-left">
        <caption className="sr-only">総合点の内訳</caption>
        <tbody>
          <tr className="text-mute">
            <th scope="row" className="py-1 pr-2 font-normal">基準</th>
            <td />
            <td className="w-12 text-right tabular-nums">60</td>
          </tr>
          {fortune.factors.map((f) => (
            <tr key={f.label}>
              <th scope="row" className="py-1 pr-2 font-normal">{f.label}</th>
              <td className="w-24 sm:w-40">
                <div className="relative h-2" aria-hidden="true">
                  <span className="absolute inset-y-0 left-1/2 w-px bg-white/25" />
                  <span
                    className={`absolute inset-y-0 rounded-sm ${f.delta >= 0 ? 'left-1/2 bg-gold-300' : 'right-1/2 bg-white/35'}`}
                    style={{ width: `${(Math.abs(f.delta) / max) * 50}%` }}
                  />
                </div>
              </td>
              <td className={`w-12 text-right tabular-nums ${f.delta >= 0 ? 'text-gold-200' : 'text-mute'}`}>
                {f.delta > 0 ? '+' : f.delta < 0 ? '−' : '±'}
                {Math.abs(f.delta)}
              </td>
            </tr>
          ))}
          <tr className="border-t border-white/10">
            <th scope="row" className="pt-2 pr-2">総合点</th>
            <td />
            <td className="pt-2 text-right font-serif text-gold-200 tabular-nums">{fortune.scores.overall}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-xs text-mute">0〜100 点の範囲に収めています。仕事・恋愛・金運・健康は、同じ要素をテーマごとの重みで計算しています。</p>
    </details>
  )
}

export function FortunePage() {
  const person = usePerson()
  const [params, setParams] = useSearchParams()
  const analysis = useAnalysis(person)

  // 開いた時点の「今日」を基準にする（描画のたびに時計を読まない）
  const [today] = useState(todayJst)
  const view: View = VIEWS.find((v) => v === params.get('v')) ?? 'day'
  const period: Period = PERIODS.find((p) => p === view) ?? 'day'
  const purpose: Purpose = PURPOSES.find((p) => p === params.get('pu')) ?? 'challenge'
  const on = params.get('on')
  const date = useMemo(() => fromIso(on) ?? today, [on, today])

  const fortune = useMemo(() => (analysis ? fortuneFor(analysis, period, date) : null), [analysis, period, date])
  const upcoming = useMemo(() => (analysis && PERIODS.includes(view as Period) ? trend(analysis, period, date) : []), [analysis, view, period, date])

  if (!person || !analysis || !fortune) return <NeedPerson what="運勢" />

  const update = (fn: (p: URLSearchParams) => void) => {
    const updated = new URLSearchParams(params)
    fn(updated)
    setParams(updated, { replace: true })
  }
  const go = (nextView: View, nextDate: DateParts) =>
    update((p) => {
      if (nextView === 'day') p.delete('v')
      else p.set('v', nextView)
      if (sameDate(nextDate, today)) p.delete('on')
      else p.set('on', toIso(nextDate))
    })

  const tabs = (
    <div role="tablist" aria-label="運勢の種類" className="mt-3 flex flex-wrap gap-1 rounded-2xl border border-white/15 p-1 sm:inline-flex sm:rounded-full">
      {VIEWS.map((v) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={v === view}
          className={`cursor-pointer rounded-full px-4 py-1.5 text-sm transition ${
            v === view ? 'bg-gold-400/25 text-gold-200' : 'text-mute hover:text-gold-200'
          }`}
          onClick={() => go(v, v === 'lucky' ? today : date)}
        >
          {VIEW_NAMES[v]}
        </button>
      ))}
    </div>
  )
  const heading = <p className="text-sm text-mute">{person.name ? `${person.name} さんの運勢` : 'あなたの運勢'}</p>

  if (view === 'calendar') {
    return (
      <section className="card">
        {heading}
        {tabs}
        <div className="mt-5">
          <CalendarView analysis={analysis} month={date} today={today} onMonth={(m) => go('calendar', m)} onPick={(d) => go('day', d)} />
        </div>
      </section>
    )
  }
  if (view === 'lucky') {
    return (
      <section className="card">
        {heading}
        {tabs}
        <div className="mt-5">
          <LuckyDaysView
            analysis={analysis}
            purpose={purpose}
            from={today}
            onPurpose={(p) => update((params) => (p === 'challenge' ? params.delete('pu') : params.set('pu', p)))}
            onPick={(d) => go('day', d)}
          />
        </div>
      </section>
    )
  }

  const isCurrent = periodRange(period, date).startMs === periodRange(period, today).startMs
  const when = isCurrent ? PERIOD_LABELS[period] : { day: 'この日', month: 'この月', year: 'この年' }[period]
  const god = TEN_GOD_TEXTS[fortune.god]
  const lucky = ELEMENT_TEXTS[fortune.luckyElement]
  const previous = shifted(period, date, -1)
  const next = shifted(period, date, 1)
  const inRange = (d: DateParts) => toIso(d) >= toIso(MIN) && toIso(d) <= toIso(MAX)

  const yojin = yojinNote(fortune.yojinValue, ELEMENTS[analysis.yojin.useful], ELEMENTS[analysis.yojin.harmful])
  const notes = [
    fortune.daiunOverlap ? DAIUN_OVERLAP_NOTES[fortune.daiunOverlap] : null,
    yojin ? { label: fortune.yojinValue > 0 ? '用神' : '忌神', text: yojin } : null,
    fortune.stemCombine ? STEM_COMBINE_NOTE : null,
    fortune.dayRelation ? RELATION_NOTES[fortune.dayRelation] : null,
    fortune.isVoid ? VOID_NOTE : null,
  ].filter((note) => note !== null)

  return (
    <>
      <section className="card">
        {heading}
        {tabs}

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            className="btn-ghost px-3"
            disabled={!inRange(previous)}
            onClick={() => go(view, previous)}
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
                  onClick={() => go(view, today)}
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
            onClick={() => go(view, next)}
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
            {fortune.daiunPillar && (
              <p className="mt-2 text-xs text-mute">
                この時期の大運：{pillarName(fortune.daiunPillar)}（「{TEN_GODS[tenGod(analysis.chart.dayStem, fortune.daiunPillar.stem)]}」の大運）の 10 年の中での{when === '今年' || when === 'この年' ? '1 年' : 'ひと月'}です。
              </p>
            )}
          </div>
        </div>

        <Factors fortune={fortune} />
        <EvidenceList
          label="この期間の干支と命式の関係"
          items={[
            { label: `${{ day: '日', month: '月', year: '年' }[period]}の干支 ${pillarName(fortune.pillar)}`, detail: `日干から見て「${TEN_GODS[fortune.god]}」・十二運「${TWELVE_STAGES[fortune.stage]}」` },
            { label: '用神との関係', detail: `${ELEMENTS[analysis.yojin.useful]}が用神、${ELEMENTS[analysis.yojin.harmful]}が忌神。巡りの評価 ${fortune.yojinValue > 0 ? '+' : ''}${fortune.yojinValue.toFixed(2)}（−1〜+1）` },
            ...(fortune.dayRelation ? [{ label: '日支との関係', detail: RELATION_NOTES[fortune.dayRelation].label }] : []),
            ...(fortune.monthRelation ? [{ label: '月支との関係', detail: RELATION_NOTES[fortune.monthRelation].label }] : []),
          ]}
        />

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
                onClick={() => go(view, item.date)}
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
