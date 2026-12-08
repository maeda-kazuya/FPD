import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { EvidenceList } from '../../components/Evidence'
import { PillarChars } from '../../components/Kanshi'
import { LineChart } from '../../components/LineChart'
import { ScoreBar, ScoreRing, Stars } from '../../components/Score'
import { TAG_LABELS, overallHeadline } from '../../content/fortune'
import { INTERACTION_LABELS } from '../../content/interactions'
import { PALACE_LABELS } from '../../content/palaces'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import {
  THEME_NAMES,
  YEAR_SECTIONS,
  YEAR_SECTION_LABELS,
  composeYearReading,
  luckyActions,
  monthNote,
  quarterText,
} from '../../content/yearReading'
import { PILLAR_LABELS } from '../../core/analysis'
import type { Analysis } from '../../core/analysis'
import { BRANCHES, STEMS, TEN_GODS, TWELVE_STAGES, pillarName } from '../../core/constants'
import type { DateParts } from '../../core/fortune'
import { DAY_MS } from '../../core/time'
import { YEAR_THEMES, activeRelations, themeScore, yearReadingOf } from '../../core/yearReading'
import type { YearMonth } from '../../core/yearReading'
import { jstDate } from '../../lib/date'
import { SERIES_COLORS } from '../../lib/useAnalysis'
import { Factors } from './Factors'

const STAR_NAMES = { tenotsu: '天乙貴人', toka: '桃花', ekiba: '駅馬', koen: '紅艶', yojin: '羊刃', kubo: '空亡' } as const

const monthLabel = (m: YearMonth) => `${m.start.month}月`
const monthRange = (m: YearMonth) => {
  const end = jstDate(m.endMs - DAY_MS)
  return `${m.start.month}/${m.start.day}〜${end.month}/${end.day}`
}
/** 月運の画面に移るときの代表日（節入りの 2 日後） */
const probeOf = (m: YearMonth) => jstDate(m.startMs + 2 * DAY_MS)

interface Props {
  analysis: Analysis
  year: number
  /** 今年（干支年）か */
  isCurrent: boolean
  thisYear: number
  nav: ReactNode
  onYear: (year: number) => void
  onMonth: (date: DateParts) => void
}

export function YearView({ analysis, year, isCurrent, thisYear, nav, onYear, onMonth }: Props) {
  const y = useMemo(() => yearReadingOf(analysis, year), [analysis, year])
  const reading = useMemo(() => composeYearReading(analysis, y), [analysis, y])
  const f = y.fortune
  const relations = activeRelations(y)
  const bestMonths = [...y.months].sort((a, b) => b.fortune.scores.overall - a.fortune.scores.overall)
  const top = bestMonths.slice(0, 2)
  const low = bestMonths.at(-1)!
  const start = y.months[0].start
  const end = jstDate(y.months[11].endMs - DAY_MS)

  return (
    <>
      <section className="card">
        {nav}
        <div className="mt-5 flex items-center justify-between gap-2">
          <button type="button" className="btn-ghost px-3" disabled={year <= 1901} onClick={() => onYear(year - 1)} aria-label="前の年">
            ◀
          </button>
          <div className="text-center">
            <h1 className="font-serif text-xl text-gold-200 sm:text-2xl">{year}年の年間鑑定</h1>
            <p className="text-sm text-mute">
              <PillarChars stem={f.pillar.stem} branch={f.pillar.branch} className="text-lg" /> の年（{start.month}/{start.day}〜{end.year}年 {end.month}/{end.day}）
            </p>
          </div>
          <button type="button" className="btn-ghost px-3" disabled={year >= 2099} onClick={() => onYear(year + 1)} aria-label="次の年">
            ▶
          </button>
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {year !== thisYear + 1 && (
            <button type="button" className="btn-primary px-4 py-1.5 text-sm" onClick={() => onYear(thisYear + 1)}>
              来年（{thisYear + 1}年）を見る
            </button>
          )}
          {!isCurrent && (
            <button type="button" className="btn-ghost px-4 py-1.5 text-sm" onClick={() => onYear(thisYear)}>
              今年（{thisYear}年）に戻る
            </button>
          )}
        </div>

        <div className="mt-6 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-2">
            <ScoreRing score={f.scores.overall} caption={`${year}年の総合運`} />
            <Stars score={f.scores.overall} className="text-xl" />
          </div>
          <div>
            <h2 className="font-serif text-xl text-gold-200">{overallHeadline(f.scores.overall)}</h2>
            <p className="mt-1 text-sm text-mute">
              巡る星：{TEN_GODS[f.god]}（{TEN_GOD_TEXTS[f.god].keyword}）
              {y.stars.length > 0 && `／この年の星：${y.stars.map((s) => STAR_NAMES[s]).join('・')}`}
            </p>
            <ul className="mt-3 list-inside list-disc space-y-1 text-sm sm:text-[15px]">
              <li>テーマは「{TEN_GOD_TEXTS[f.god].keyword}」。勢いを表す十二運は「{TWELVE_STAGES[f.stage]}」。</li>
              <li>
                好調な月は {top.map(monthLabel).join('と')}、ひと休みしたい月は {monthLabel(low)}。
              </li>
              <li>
                最も伸びるテーマは「{THEME_NAMES[[...YEAR_THEMES].sort((a, b) => y.themes[b].score - y.themes[a].score)[0]]}」。
              </li>
            </ul>
          </div>
        </div>
        <Factors fortune={f} />
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {YEAR_THEMES.map((theme) => (
            <ScoreBar key={theme} label={THEME_NAMES[theme]} score={y.themes[theme].score} />
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-2">{year}年の干支とあなたの命式</h2>
        <p className="text-sm text-mute">
          年の干支 {pillarName(f.pillar)} が、命式のどの柱と響き合うかを見ています。柱ごとに表す領域が違います。
        </p>
        {relations.length === 0 ? (
          <p className="mt-4 text-sm">命式のどの柱とも強い合・冲はなく、大きな波の少ない穏やかな 1 年です。</p>
        ) : (
          <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            {relations.map((r) => {
              const p = analysis.chart.pillars[r.key]!
              const kinds = [
                r.tenkoku && '天剋地冲',
                r.stemCombine && '干合',
                r.stemClash && !r.tenkoku && '天干の冲',
                ...r.branch.filter((b) => !(r.tenkoku && b === 'clash')).map((b) => INTERACTION_LABELS[b]),
              ].filter(Boolean)
              return (
                <li key={r.key} className="rounded-xl bg-white/[0.04] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-gold-200">
                      {PILLAR_LABELS[r.key]} {STEMS[p.stem]}
                      {BRANCHES[p.branch]}
                    </span>
                    {kinds.map((k) => (
                      <span key={String(k)} className="rounded-full bg-gold-400/25 px-2 py-0.5 text-xs text-gold-200">
                        {k}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-mute">{PALACE_LABELS[r.key].area}の領域に動きが出やすい</p>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="heading mb-2">テーマ別の鑑定</h2>
        <nav aria-label="年間鑑定の目次" className="flex flex-wrap gap-2">
          {YEAR_SECTIONS.map((s) => (
            <a
              key={s}
              href={`#year-${s}`}
              onClick={(e) => {
                e.preventDefault()
                document.getElementById(`year-${s}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="rounded-full border border-white/15 px-3 py-1 text-sm text-ink hover:border-gold-400/60 hover:text-gold-200"
            >
              {YEAR_SECTION_LABELS[s].title}
            </a>
          ))}
        </nav>
        <div className="mt-6 space-y-8">
          {YEAR_SECTIONS.map((s) => (
            <article key={s} id={`year-${s}`} className="scroll-mt-20">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-xl text-gold-200">{YEAR_SECTION_LABELS[s].title}</h3>
                {s !== 'overview' && (
                  <span className="text-xs text-mute">
                    良い月 {y.themes[s].best.map((i) => monthLabel(y.months[i])).join('・')}／注意 {monthLabel(y.months[y.themes[s].worst])}
                  </span>
                )}
              </div>
              <p className="text-xs text-mute">{YEAR_SECTION_LABELS[s].lead}</p>
              <div className="mt-3 space-y-4 text-sm leading-relaxed sm:text-[15px]">
                {reading[s].map((p) => (
                  <div key={p.id}>
                    <p>{p.text}</p>
                    <EvidenceList items={p.evidence} />
                  </div>
                ))}
              </div>
              {s === 'health' && <p className="hint mt-2">東洋医学の考え方による目安で、診断ではありません。気になる症状は医療機関にご相談ください。</p>}
            </article>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-2">12 か月の運気の流れ</h2>
        <p className="text-sm text-mute">月運は節入り（二十四節気）で切り替わります。{year}年の運気は立春の {start.month}/{start.day} から始まります。</p>
        <div className="mt-4">
          <LineChart
            title={`${year}年の月ごとの運気`}
            xLabels={y.months.map((m) => `${monthLabel(m)}（${monthRange(m)}）`)}
            ticks={y.months.map((m) => m.index)}
            tickLabel={(i) => monthLabel(y.months[i])}
            series={[{ name: '月運', color: SERIES_COLORS.a, values: y.months.map((m) => m.fortune.scores.overall) }]}
            notes={[...top.map((m) => ({ index: m.index, text: '好調' })), { index: low.index, text: '慎重に' }]}
            height={240}
          />
        </div>
        <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {y.months.map((m) => {
            const marks = (['useful', 'combine', 'clash', 'void', 'toka', 'tenotsu'] as const).filter((t) => m.fortune.tags.includes(t)).slice(0, 2)
            return (
              <li key={m.index}>
                <button
                  type="button"
                  onClick={() => onMonth(probeOf(m))}
                  className={`h-full w-full cursor-pointer rounded-xl border px-3 py-2 text-left transition hover:border-gold-400/60 ${
                    top.includes(m) ? 'border-gold-400/70 bg-gold-400/10' : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <span className="flex items-baseline justify-between">
                    <span className="font-serif text-base text-gold-200">{monthLabel(m)}</span>
                    <span className="font-serif text-xl text-ink tabular-nums">{m.fortune.scores.overall}</span>
                  </span>
                  <span className="block text-[11px] text-mute">
                    {monthRange(m)}・<PillarChars stem={m.fortune.pillar.stem} branch={m.fortune.pillar.branch} />・{TEN_GODS[m.fortune.god]}
                  </span>
                  <span className="mt-1 block text-xs">{monthNote(m.fortune)}</span>
                  {marks.length > 0 && (
                    <span className="mt-1 flex gap-1 text-[11px] text-gold-200">
                      {marks.map((t) => (
                        <span key={t} className="rounded-sm bg-night-950/60 px-1">
                          {TAG_LABELS[t].name}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="card">
        <h2 className="heading mb-4">テーマ別の良い月・注意する月</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="text-xs text-mute">
              <tr>
                <th className="py-1 pr-2 font-normal">テーマ</th>
                <th className="py-1 pr-2 font-normal">年の点数</th>
                <th className="py-1 pr-2 font-normal">良い月</th>
                <th className="py-1 font-normal">注意する月</th>
              </tr>
            </thead>
            <tbody>
              {YEAR_THEMES.map((theme) => {
                const t = y.themes[theme]
                return (
                  <tr key={theme} className="border-t border-white/10">
                    <th scope="row" className="py-2 pr-2 font-normal text-gold-200">
                      {THEME_NAMES[theme]}
                    </th>
                    <td className="py-2 pr-2 tabular-nums">{t.score}</td>
                    <td className="py-2 pr-2">
                      {t.best.map((i) => `${monthLabel(y.months[i])}（${themeScore(y.months[i].fortune, theme)}）`).join('・')}
                    </td>
                    <td className="py-2">
                      {monthLabel(y.months[t.worst])}（{themeScore(y.months[t.worst].fortune, theme)}）
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <h3 className="mt-6 font-serif text-lg text-gold-200">季節ごとの過ごし方</h3>
        <ul className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
          {y.quarters.map((q) => (
            <li key={q.label} className="rounded-xl bg-white/[0.04] p-3">
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-gold-200">
                  {q.label}（{q.months.map((i) => monthLabel(y.months[i])).join('・')}）
                </span>
                <span className="text-xs text-mute">平均 {q.average}</span>
              </div>
              <p className="mt-1">{quarterText(q.average, q.bestTheme)}</p>
            </li>
          ))}
        </ul>

        <h3 className="mt-6 font-serif text-lg text-gold-200">{year}年の開運アクション</h3>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm sm:text-[15px]">
          {luckyActions(analysis, y).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
