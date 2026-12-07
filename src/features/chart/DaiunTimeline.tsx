import { useState } from 'react'
import { GenderPrompt } from '../../components/GenderPrompt'
import { PillarChars } from '../../components/Kanshi'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import { ROLE_DESCRIPTIONS } from '../../content/yojin'
import { pillarYojinValue } from '../../core/analysis'
import type { Analysis } from '../../core/analysis'
import { ELEMENTS, TEN_GODS, TWELVE_STAGES, stemElement } from '../../core/constants'
import { buildDaiun, currentDaiunIndex } from '../../core/daiun'
import { daiunBaseScore } from '../../core/lifeGraph'
import type { Pillar } from '../../core/types'
import { formatAge, todayJst } from '../../lib/date'

function DaiunReading({ analysis, pillar, god, heading }: { analysis: Analysis; pillar: Pillar; god: number; heading: string }) {
  const element = stemElement(pillar.stem)
  const role = analysis.yojin.roles[element]
  const value = pillarYojinValue(analysis, pillar.stem, pillar.branch)
  const tone =
    value >= 0.4 ? '命式を整える気が巡る、追い風の 10 年です。' : value <= -0.4 ? '命式の偏りが強まりやすい 10 年。無理を避け、守りを固めて。' : '良くも悪くも穏やかな 10 年。自分の選択が結果を左右します。'
  return (
    <div className="rounded-xl bg-white/[0.04] p-3">
      <h4 className="text-xs font-semibold text-gold-300">{heading}</h4>
      <p className="mt-1">
        <PillarChars stem={pillar.stem} branch={pillar.branch} className="mr-1 text-lg" />「{TEN_GODS[god]}」の大運（{TEN_GOD_TEXTS[god].keyword}）。
        {TEN_GOD_TEXTS[god].fortune.overview.replace('{期間}', 'この 10 年')}
      </p>
      <p className="mt-1 text-mute">
        天干「{ELEMENTS[element]}」はあなたの{role}。{ROLE_DESCRIPTIONS[role]}
        {tone}
      </p>
    </div>
  )
}

export function DaiunTimeline({ analysis }: { analysis: Analysis }) {
  const { chart } = analysis
  const [thisYear] = useState(() => todayJst().year)
  const gender = chart.input.gender
  if (!gender) return <GenderPrompt purpose="大運" />

  const daiun = buildDaiun(chart, gender)
  const current = currentDaiunIndex(daiun, thisYear)
  const active = current >= 0 ? daiun.periods[current] : null
  const next = daiun.periods[current + 1]

  return (
    <div>
      <p className="text-sm text-mute">
        {daiun.forward ? '順行' : '逆行'}・立運 {formatAge(daiun.startAgeMonths)}。10 年ごとに運気のテーマが切り替わります。数字は用神との相性と十二運から見た基調点です。
        {!chart.time.hasTime && '（出生時刻が不明のため、立運は正午生まれとして計算しています）'}
      </p>
      <ol className="mt-4 flex snap-x gap-2 overflow-x-auto pb-2">
        {daiun.periods.map((period, i) => (
          <li
            key={period.startYear}
            aria-current={i === current ? 'true' : undefined}
            ref={
              i === current
                ? (el) => {
                    const list = el?.parentElement
                    if (el && list) list.scrollLeft += el.getBoundingClientRect().left - list.getBoundingClientRect().left - 8
                  }
                : undefined
            }
            className={`w-24 shrink-0 snap-start rounded-xl border px-2 py-3 text-center ${
              i === current ? 'border-gold-400 bg-gold-400/15' : 'border-white/10 bg-white/[0.03]'
            }`}
          >
            <div className="text-xs text-mute">{formatAge(period.startAgeMonths)}〜</div>
            <PillarChars stem={period.pillar.stem} branch={period.pillar.branch} className="mt-1 block text-2xl" />
            <div className="mt-1 text-sm text-ink">{TEN_GODS[period.stemGod]}</div>
            <div className="text-xs text-mute">{TWELVE_STAGES[period.stage]}</div>
            <div className="mt-1 font-serif text-base text-gold-200 tabular-nums">{Math.round(daiunBaseScore(analysis, period.pillar))}</div>
            <div className="text-[11px] text-mute">{period.startYear}年〜</div>
          </li>
        ))}
      </ol>
      <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
        {active ? (
          <DaiunReading analysis={analysis} pillar={active.pillar} god={active.stemGod} heading={`いまの大運（${active.startYear}年〜）`} />
        ) : (
          <p className="text-mute">いまは立運前で、月柱の運気が続いている時期です。</p>
        )}
        {next && <DaiunReading analysis={analysis} pillar={next.pillar} god={next.stemGod} heading={`次の大運（${next.startYear}年〜）`} />}
      </div>
    </div>
  )
}
