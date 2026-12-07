import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { GenderPrompt } from '../../components/GenderPrompt'
import { PillarChars } from '../../components/Kanshi'
import { LineChart } from '../../components/LineChart'
import { NeedPerson } from '../../components/NeedPerson'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import type { Analysis } from '../../core/analysis'
import { TEN_GODS, pillarName } from '../../core/constants'
import { daiunOf, fortuneFor } from '../../core/fortune'
import { lifeGraph } from '../../core/lifeGraph'
import type { LifePoint, TurningPoint } from '../../core/lifeGraph'
import { todayJst } from '../../lib/date'
import { usePerson } from '../../lib/person'
import { SERIES_COLORS, useAnalysis } from '../../lib/useAnalysis'

const TURNING_LABELS: Record<TurningPoint, { name: string; text: string }> = {
  daiunChange: { name: '大運の切り替わり', text: '10 年単位のテーマが入れ替わる年。環境や価値観に変化が起きやすい' },
  dayClash: { name: '日柱と天剋地冲', text: '自分自身の柱と年の干支が正面からぶつかる年。住まい・仕事・関係の大きな転機に' },
  daiunClash: { name: '大運と天剋地冲', text: '大運と年の干支がぶつかる年。積み上げてきたものを見直す節目に' },
}

const withParam = (search: string, key: string, value: string) => {
  const params = new URLSearchParams(search)
  params.set(key, value)
  return `?${params}`
}

/** 5 年の移動平均で、山と谷（それぞれ最大 2 つ、10 年以上離す）を探す */
function peaksAndValleys(points: LifePoint[]) {
  const smooth = points.map((_, i) => {
    const window = points.slice(Math.max(0, i - 2), i + 3)
    return window.reduce((sum, p) => sum + p.score, 0) / window.length
  })
  const pick = (order: number[]) => {
    const chosen: number[] = []
    for (const i of order) {
      if (chosen.every((c) => Math.abs(c - i) >= 10)) chosen.push(i)
      if (chosen.length === 2) break
    }
    return chosen
  }
  const indices = points.map((_, i) => i).filter((i) => i >= 3)
  const peaks = pick([...indices].sort((a, b) => smooth[b] - smooth[a]))
  const valleys = pick([...indices].sort((a, b) => smooth[a] - smooth[b]))
  return { peaks, valleys }
}

function NextYears({ analysis, points, age }: { analysis: Analysis; points: LifePoint[]; age: number }) {
  const rows = points.filter((p) => p.age >= age && p.age < age + 10)
  return (
    <ol className="space-y-2">
      {rows.map((p) => {
        const fortune = fortuneFor(analysis, 'year', { year: p.year, month: 7, day: 1 })
        return (
          <li key={p.year} className="grid grid-cols-[4.5rem_1fr_auto] items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
            <div>
              <div className="font-serif text-base text-gold-200">{p.year}年</div>
              <div className="text-xs text-mute">{p.age} 歳</div>
            </div>
            <div>
              <div>
                <PillarChars stem={fortune.pillar.stem} branch={fortune.pillar.branch} className="mr-1 text-base" />
                「{TEN_GODS[fortune.god]}」の年 — {TEN_GOD_TEXTS[fortune.god].keyword}
              </div>
              {p.turning.length > 0 && (
                <ul className="mt-1 space-y-0.5 text-xs">
                  {p.turning.map((t) => (
                    <li key={t}>
                      <span className="mr-1 rounded-full bg-gold-400/25 px-2 py-0.5 text-gold-200">{TURNING_LABELS[t].name}</span>
                      <span className="text-mute">{TURNING_LABELS[t].text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="text-right">
              <div className="font-serif text-xl text-gold-200 tabular-nums">{p.score}</div>
              <div className="text-[11px] text-mute">年運 {p.annual}</div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function LifePage() {
  const person = usePerson()
  const { search } = useLocation()
  const analysis = useAnalysis(person)
  const [today] = useState(todayJst)
  const points = useMemo(() => (analysis ? lifeGraph(analysis) : null), [analysis])

  if (!person || !analysis) return <NeedPerson what="人生の運気グラフ" />

  const name = person.name ? `${person.name} さん` : 'あなた'
  if (!points) {
    return (
      <section className="card">
        <h1 className="heading mb-3">人生の運気グラフ</h1>
        <GenderPrompt purpose="人生の運気グラフ" />
      </section>
    )
  }

  const daiun = daiunOf(analysis.chart)!
  const age = Math.max(0, Math.min(points.length - 1, today.year - analysis.chart.input.year))
  const xLabels = points.map((p) => `${p.age}歳（${p.year}年）`)
  const ticks = points.map((p, i) => (p.age % 10 === 0 ? i : -1)).filter((i) => i >= 0)
  const bands = daiun.periods
    .map((period, i) => {
      const from = points.findIndex((p) => p.daiunIndex === i)
      const last = points.findLastIndex((p) => p.daiunIndex === i)
      return from < 0 ? null : { from, to: Math.min(points.length - 1, last + 1), label: pillarName(period.pillar) }
    })
    .filter((b) => b !== null)
  const { peaks, valleys } = peaksAndValleys(points)
  const notes = [...peaks.map((i) => ({ index: i, text: `山 ${points[i].age}歳` })), ...valleys.map((i) => ({ index: i, text: `谷 ${points[i].age}歳` }))]

  const periodsSummary = daiun.periods
    .map((period, i) => {
      const inside = points.filter((p) => p.daiunIndex === i)
      if (inside.length === 0) return null
      const avg = Math.round(inside.reduce((s, p) => s + p.score, 0) / inside.length)
      return { period, avg, from: inside[0].age, to: inside[inside.length - 1].age, current: inside.some((p) => p.age === age) }
    })
    .filter((x) => x !== null)
  const bestPeriod = [...periodsSummary].sort((a, b) => b.avg - a.avg)[0]
  const futurePeriods = periodsSummary.filter((s) => s.to >= age)
  const nextBest = [...futurePeriods].sort((a, b) => b.avg - a.avg)[0]

  return (
    <>
      <section className="card">
        <p className="text-sm text-mute">{name}の人生の流れ</p>
        <h1 className="heading mt-1 mb-2">人生の運気グラフ</h1>
        <p className="text-sm text-mute">
          10 年ごとの大運（背景の帯）を土台に、毎年の年運を重ねた 0〜90 歳の運気です。帯の上の干支がその時期の大運、点線が現在地です。
        </p>
        <div className="mt-4">
          <LineChart
            title={`${name}の 0〜90 歳の運気`}
            xLabels={xLabels}
            ticks={ticks}
            tickLabel={(i) => `${points[i].age}歳`}
            series={[{ name: '運気', color: SERIES_COLORS.a, values: points.map((p) => p.score) }]}
            bands={bands}
            markers={[{ index: age, label: `いま ${points[age].age}歳` }]}
            notes={notes}
            height={300}
          />
        </div>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {bestPeriod && (
            <div className="rounded-xl bg-white/[0.04] p-3">
              <h2 className="text-xs font-semibold text-gold-300">生涯でいちばん追い風の 10 年</h2>
              <p className="mt-1">
                <PillarChars stem={bestPeriod.period.pillar.stem} branch={bestPeriod.period.pillar.branch} className="mr-1 text-lg" />
                {bestPeriod.from}〜{bestPeriod.to} 歳（平均 {bestPeriod.avg}）。「{TEN_GODS[bestPeriod.period.stemGod]}」の大運で、
                {TEN_GOD_TEXTS[bestPeriod.period.stemGod].keyword}がテーマになります。
              </p>
            </div>
          )}
          {nextBest && nextBest !== bestPeriod && (
            <div className="rounded-xl bg-white/[0.04] p-3">
              <h2 className="text-xs font-semibold text-gold-300">これからの追い風の 10 年</h2>
              <p className="mt-1">
                <PillarChars stem={nextBest.period.pillar.stem} branch={nextBest.period.pillar.branch} className="mr-1 text-lg" />
                {nextBest.from}〜{nextBest.to} 歳（平均 {nextBest.avg}）。準備しておくと、この時期に大きく実ります。
              </p>
            </div>
          )}
        </div>
        <p className="hint mt-3">運気の点数は、大運の基調（用神との相性・十二運）を 55%、その年の年運を 45% の重みで合わせたものです。</p>
      </section>

      <section className="card">
        <h2 className="heading mb-2">これからの 10 年</h2>
        <p className="mb-4 text-sm text-mute">年ごとの運気と、転機になりやすい年の印です。年運は立春で切り替わります。</p>
        <NextYears analysis={analysis} points={points} age={age} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to={{ pathname: '/fortune', search: withParam(search, 'v', 'year') }} className="btn-ghost">
            今年の運勢を詳しく
          </Link>
          <Link to={{ pathname: '/chart', search }} className="btn-ghost">
            大運の読みを見る
          </Link>
        </div>
      </section>
    </>
  )
}
