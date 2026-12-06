import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { PillarChars } from '../../components/Kanshi'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import { TEN_GODS, TWELVE_STAGES } from '../../core/constants'
import { buildDaiun, currentDaiunIndex } from '../../core/daiun'
import type { Chart, Gender } from '../../core/types'
import { formatAge, todayJst } from '../../lib/date'

export function DaiunTimeline({ chart }: { chart: Chart }) {
  const [params, setParams] = useSearchParams()
  const [thisYear] = useState(() => todayJst().year)
  const gender = chart.input.gender

  const chooseGender = (next: Gender) => {
    const updated = new URLSearchParams(params)
    updated.set('g', next)
    setParams(updated, { replace: true })
  }

  if (!gender) {
    return (
      <div>
        <p className="text-sm text-mute">
          大運は、生まれ年の陰陽と性別で巡る向きが決まります。表示するには性別を選んでください（大運の計算にだけ使います）。
        </p>
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn-ghost" onClick={() => chooseGender('f')}>
            女性
          </button>
          <button type="button" className="btn-ghost" onClick={() => chooseGender('m')}>
            男性
          </button>
        </div>
      </div>
    )
  }

  const daiun = buildDaiun(chart, gender)
  const current = currentDaiunIndex(daiun, thisYear)
  const active = current >= 0 ? daiun.periods[current] : null

  return (
    <div>
      <p className="text-sm text-mute">
        {daiun.forward ? '順行' : '逆行'}・立運 {formatAge(daiun.startAgeMonths)}。10 年ごとに運気のテーマが切り替わります。
        {!chart.time.hasTime && '（出生時刻が不明のため、立運は正午生まれとして計算しています）'}
      </p>
      <ol className="mt-4 flex snap-x gap-2 overflow-x-auto pb-2">
        {daiun.periods.map((period, i) => (
          <li
            key={period.startYear}
            aria-current={i === current ? 'true' : undefined}
            // いまの大運が見える位置まで、横スクロールだけを動かす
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
            <div className="mt-1 text-[11px] text-mute">{period.startYear}年〜</div>
          </li>
        ))}
      </ol>
      {active ? (
        <p className="mt-3 text-sm">
          <span className="text-gold-200">いまの大運は「{TEN_GODS[active.stemGod]}」</span>（
          {TEN_GOD_TEXTS[active.stemGod].keyword}）。
          {TEN_GOD_TEXTS[active.stemGod].fortune.overview.replace('{期間}', 'この 10 年')}
        </p>
      ) : (
        <p className="mt-3 text-sm text-mute">いまは立運前で、月柱の運気が続いている時期です。</p>
      )}
    </div>
  )
}
