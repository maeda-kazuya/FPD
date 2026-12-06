import { useMemo } from 'react'
import { Link, useLocation } from 'react-router'
import { NeedPerson } from '../../components/NeedPerson'
import { StemChar } from '../../components/Kanshi'
import { DAY_MASTERS } from '../../content/dayMaster'
import { ELEMENT_TEXTS, STRENGTH_TEXTS } from '../../content/elements'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import { STAGE_TEXTS } from '../../content/twelveStages'
import { buildChart } from '../../core/chart'
import { BRANCHES, ELEMENTS, STEMS, STEM_READINGS, TEN_GODS, TWELVE_STAGES, pillarName } from '../../core/constants'
import { elementExtremes } from '../../core/elements'
import type { Chart } from '../../core/types'
import { jstDate } from '../../lib/date'
import { describePerson, personToInput, usePerson } from '../../lib/person'
import { drawChartCard } from '../../lib/shareImage'
import { addProfile, isSaved, useProfiles } from '../../lib/storage'
import { ShareBar } from '../share/ShareBar'
import { DaiunTimeline } from './DaiunTimeline'
import { ElementRadar } from './ElementRadar'
import { PillarTable } from './PillarTable'

const pad = (n: number) => String(n).padStart(2, '0')

function TimeNotes({ chart }: { chart: Chart }) {
  const { time, ambiguousMonth } = chart
  const notes: string[] = []
  if (time.wall) {
    const clock = `${pad(time.wall.hour)}:${pad(time.wall.minute)}`
    const sign = time.correctionMinutes >= 0 ? '+' : '−'
    const diff = `${sign}${Math.abs(time.correctionMinutes)} 分`
    if (time.trueSolar) {
      notes.push(`真太陽時 ${clock}（入力時刻から ${diff}${time.dst ? '・夏時間の補正を含む' : ''}）で日柱・時柱を求めています。`)
    } else if (time.dst) {
      notes.push(`当時は夏時間だったため、標準時 ${clock}（${diff}）として計算しています。`)
    } else {
      notes.push('出生地の指定がないため、日本標準時のまま計算しています。')
    }
  } else {
    notes.push('出生時刻が不明のため、年柱・月柱・日柱の三柱で鑑定しています。')
  }
  if (ambiguousMonth) {
    const at = new Date(ambiguousMonth.termUtcMs + 9 * 3600_000)
    const clock = `${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}`
    notes.push(
      `この日は ${clock} に「${ambiguousMonth.termName}」の節入りがあります。それより前の生まれなら月柱は${pillarName(ambiguousMonth.before)}、後なら${pillarName(ambiguousMonth.after)}です${ambiguousMonth.termName === '立春' ? '。立春は年の変わり目でもあるため、年柱も変わります' : ''}（正午生まれとして表示中）。出生時刻を入力すると確定できます。`,
    )
  }
  return (
    <ul className="mt-4 space-y-1 text-xs text-mute">
      {notes.map((note) => (
        <li key={note}>※ {note}</li>
      ))}
    </ul>
  )
}

export function ChartPage() {
  const person = usePerson()
  const { search } = useLocation()
  const profiles = useProfiles()
  const chart = useMemo(() => (person ? buildChart(personToInput(person)) : null), [person])

  if (!person || !chart) return <NeedPerson what="命式" />

  const master = DAY_MASTERS[chart.dayStem]
  const centerGod = chart.pillars.month.branchGod
  const dayStage = chart.pillars.day.stage
  const { strongest, weakest } = elementExtremes(chart.elements)
  const strength = STRENGTH_TEXTS[chart.strength]
  const saved = isSaved(profiles, person)
  const born = jstDate(chart.time.utcMs)

  return (
    <>
      <section className="card">
        <p className="text-sm text-mute">
          {person.name ? `${person.name} さん・` : ''}
          {describePerson(person)} 生まれ
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <StemChar stem={chart.dayStem} className="font-serif text-7xl leading-none" />
          <div>
            <h1 className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">
              日干「{STEMS[chart.dayStem]}」— {master.symbol}の人
            </h1>
            <p className="text-sm text-mute">
              {STEM_READINGS[chart.dayStem]}／{master.catchphrase}
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to={{ pathname: '/fortune', search }} className="btn-primary">
            今日の運勢を見る
          </Link>
          <Link to={{ pathname: '/compatibility', search }} className="btn-ghost">
            相性を占う
          </Link>
          <button type="button" className="btn-ghost" disabled={saved} onClick={() => addProfile(person)}>
            {saved ? '保存済み' : 'この人を保存'}
          </button>
          <Link to={{ pathname: '/', search }} className="btn-ghost">
            条件を変更
          </Link>
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-4">命式</h2>
        <PillarTable chart={chart} />
        <p className="mt-4 text-sm">
          <span className="text-mute">空亡（天中殺）：</span>
          <span className="font-serif text-lg text-gold-200">
            {chart.voidBranches.map((b) => BRANCHES[b]).join('・')}
          </span>
        </p>
        <TimeNotes chart={chart} />
      </section>

      <section className="card">
        <h2 className="heading mb-4">性格と才能</h2>
        <div className="space-y-5 text-sm sm:text-[15px]">
          <div>
            <h3 className="font-serif text-lg text-gold-200">
              本質：{STEMS[chart.dayStem]}（{master.symbol}）
            </h3>
            <p className="mt-1">{master.personality}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-white/[0.04] p-3">
                <h4 className="text-xs font-semibold text-gold-300">強み</h4>
                <ul className="mt-1 list-inside list-disc">
                  {master.strengths.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-3">
                <h4 className="text-xs font-semibold text-gold-300">気をつけたいところ</h4>
                <ul className="mt-1 list-inside list-disc">
                  {master.cautions.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div>
            <h3 className="font-serif text-lg text-gold-200">
              中心星：{TEN_GODS[centerGod]}
              <span className="ml-2 text-xs text-mute">{TEN_GOD_TEXTS[centerGod].keyword}</span>
            </h3>
            <p className="mt-1">
              月支の蔵干から出る、社会での顔を表す星です。{TEN_GOD_TEXTS[centerGod].nature}
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg text-gold-200">
              日柱の十二運：{TWELVE_STAGES[dayStage]}
              <span className="ml-2 text-xs text-mute">{STAGE_TEXTS[dayStage].image}のエネルギー</span>
            </h3>
            <p className="mt-1">{STAGE_TEXTS[dayStage].nature}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <h3 className="font-serif text-lg text-gold-200">仕事</h3>
              <p className="mt-1">{master.work}</p>
            </div>
            <div>
              <h3 className="font-serif text-lg text-gold-200">恋愛</h3>
              <p className="mt-1">{master.love}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-4">五行バランス</h2>
        <div className="grid items-center gap-6 sm:grid-cols-[280px_1fr]">
          <ElementRadar scores={chart.elements} />
          <div className="space-y-4 text-sm sm:text-[15px]">
            <div>
              <h3 className="font-serif text-lg text-gold-200">
                {strength.label}
                <span className="ml-2 text-xs text-mute">
                  日主を支える気 {Math.round(chart.supportRatio * 100)}%
                </span>
              </h3>
              <p className="mt-1">{strength.text}</p>
            </div>
            <div>
              <h3 className="font-serif text-lg" style={{ color: ELEMENT_TEXTS[strongest].color }}>
                多い五行：{ELEMENTS[strongest]}
                <span className="ml-2 text-xs text-mute">{ELEMENT_TEXTS[strongest].meaning}</span>
              </h3>
              <p className="mt-1">{ELEMENT_TEXTS[strongest].excess}</p>
            </div>
            <div>
              <h3 className="font-serif text-lg" style={{ color: ELEMENT_TEXTS[weakest].color }}>
                少ない五行：{ELEMENTS[weakest]}
                <span className="ml-2 text-xs text-mute">{ELEMENT_TEXTS[weakest].meaning}</span>
              </h3>
              <p className="mt-1">{ELEMENT_TEXTS[weakest].lack}</p>
              <p className="mt-1 text-xs text-mute">
                補うヒント：{ELEMENT_TEXTS[weakest].colorName}の色、{ELEMENT_TEXTS[weakest].direction}の方角、
                {ELEMENT_TEXTS[weakest].items}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-3">大運（10 年ごとの運気）</h2>
        <DaiunTimeline chart={chart} />
      </section>

      <section className="card">
        <h2 className="heading mb-3">結果をシェア</h2>
        <ShareBar
          text={`${person.name ? `${person.name} さん` : '私'}の日干は「${STEMS[chart.dayStem]}」、${master.symbol}の人でした。`}
          draw={() => drawChartCard(chart, person.name)}
          fileName={`shichu-${born.year}${pad(born.month)}${pad(born.day)}.png`}
        />
      </section>
    </>
  )
}
