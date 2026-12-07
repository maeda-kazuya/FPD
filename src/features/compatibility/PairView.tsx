import { useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { EvidenceList } from '../../components/Evidence'
import { PillarChars } from '../../components/Kanshi'
import { LineChart } from '../../components/LineChart'
import { ScoreBar, ScoreRing } from '../../components/Score'
import { BRANCH_KIND_TEXTS, ELEMENT_KIND_TEXTS, STEM_KIND_TEXTS, VOID_KIND_TEXTS, gradeOf } from '../../content/compatibility'
import { DAY_MASTERS } from '../../content/dayMaster'
import { DAY_PILLARS } from '../../content/dayPillars'
import { PURPOSE_TEXTS, RELATION_ITEM_LABELS, SYNC_TEXTS, extraItemText } from '../../content/relationship'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import type { Analysis } from '../../core/analysis'
import type { CompatibilityItem } from '../../core/compatibility'
import { STEMS, TEN_GODS, pillarIndex } from '../../core/constants'
import { relationshipOf, syncYears } from '../../core/relationship'
import type { RelationItem, RelationPurpose } from '../../core/relationship'
import { todayJst } from '../../lib/date'
import { describePerson, usePerson, validatePerson, writePerson } from '../../lib/person'
import type { Person } from '../../lib/person'
import { drawCompatibilityCard } from '../../lib/shareImage'
import { SERIES_COLORS, useAnalysis } from '../../lib/useAnalysis'
import { PillarTable } from '../chart/PillarTable'
import { PersonFields } from '../input/PersonFields'
import { draftFromPerson, personFromDraft } from '../input/personDraft'
import { ShareBar } from '../share/ShareBar'

const RELATION_PURPOSES = Object.keys(PURPOSE_TEXTS) as RelationPurpose[]

function baseText(item: CompatibilityItem): { label: string; text: string } {
  switch (item.key) {
    case 'dayStem':
      return STEM_KIND_TEXTS[item.kind]
    case 'dayBranch':
    case 'monthBranch':
      return BRANCH_KIND_TEXTS[item.kind]
    case 'elements':
      return ELEMENT_KIND_TEXTS[item.kind]
    case 'void':
      return VOID_KIND_TEXTS[item.kind]
  }
}

const itemText = (item: RelationItem) => (item.base ? baseText(item.base) : extraItemText(item.key, item.score))

function PersonSummary({ title, person, analysis }: { title: string; person: Person; analysis: Analysis }) {
  const { chart } = analysis
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs text-mute">{title}</p>
      <p className="truncate font-medium">{person.name || describePerson(person)}</p>
      <p className="text-xs text-mute">
        日干 {STEMS[chart.dayStem]}・{DAY_MASTERS[chart.dayStem].symbol}の人／{DAY_PILLARS[pillarIndex(chart.pillars.day)].catchphrase}
      </p>
      <div className="mt-3">
        <PillarTable chart={chart} compact />
      </div>
    </div>
  )
}

function Sync({ a, b, nameA, nameB }: { a: Analysis; b: Analysis; nameA: string; nameB: string }) {
  const [thisYear] = useState(() => todayJst().year)
  const years = useMemo(() => syncYears(a, b, thisYear, 10), [a, b, thisYear])
  const hasGender = Boolean(a.chart.input.gender && b.chart.input.gender)
  const marked = years.filter((y) => y.kind)
  return (
    <section className="card">
      <h2 className="heading mb-2">ふたりの運気の同期（これから 10 年）</h2>
      <p className="text-sm text-mute">
        ふたりの年ごとの運気を重ねました。そろって好調な年は共同の挑戦に、どちらかが不調な年は支え合いに向きます。
        {!hasGender && '（性別が未入力の人は大運を含めず、年運だけで計算しています。性別を入れると精度が上がります）'}
      </p>
      <div className="mt-4">
        <LineChart
          title={`${nameA}と${nameB}の運気（${thisYear}〜${thisYear + years.length - 1}年）`}
          xLabels={years.map((y) => `${y.year}年`)}
          ticks={years.map((_, i) => i).filter((i) => i % 2 === 0)}
          series={[
            { name: nameA, color: SERIES_COLORS.a, values: years.map((y) => y.a) },
            { name: nameB, color: SERIES_COLORS.b, values: years.map((y) => y.b) },
          ]}
          height={240}
        />
      </div>
      {marked.length > 0 ? (
        <ul className="mt-4 space-y-2 text-sm">
          {marked.map((y) => (
            <li key={y.year} className="rounded-xl bg-white/[0.04] p-3">
              <span className="mr-2 font-serif text-gold-200">{y.year}年</span>
              <span className="mr-2 rounded-full bg-gold-400/25 px-2 py-0.5 text-xs text-gold-200">{SYNC_TEXTS[y.kind!].label}</span>
              {SYNC_TEXTS[y.kind!].text(nameA, nameB)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-mute">この 10 年は、ふたりとも大きな波のない穏やかな流れです。</p>
      )}
    </section>
  )
}

export function PairView({ tabs }: { tabs: ReactNode }) {
  const [params, setParams] = useSearchParams()
  const me = usePerson()
  const partner = usePerson('2')
  const a = useAnalysis(me)
  const b = useAnalysis(partner)
  const [editing, setEditing] = useState(!me || !partner)
  const [draftA, setDraftA] = useState(() => draftFromPerson(me))
  const [draftB, setDraftB] = useState(() => draftFromPerson(partner))
  const [error, setError] = useState<string | null>(null)
  const purpose: RelationPurpose = RELATION_PURPOSES.find((p) => p === params.get('goal')) ?? 'love'
  const result = useMemo(() => (a && b ? relationshipOf(a, b, purpose) : null), [a, b, purpose])

  const setPurpose = (next: RelationPurpose) => {
    const updated = new URLSearchParams(params)
    if (next === 'love') updated.delete('goal')
    else updated.set('goal', next)
    setParams(updated, { replace: true })
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const people: [string, Person | null][] = [
      ['あなた', personFromDraft(draftA)],
      ['お相手', personFromDraft(draftB)],
    ]
    for (const [label, person] of people) {
      if (!person) {
        setError(`${label}の生年月日を選んでください`)
        return
      }
      const invalid = validatePerson(person)
      if (invalid) {
        setError(`${label}：${invalid}`)
        return
      }
    }
    const updated = new URLSearchParams(params)
    writePerson(updated, people[0][1]!)
    writePerson(updated, people[1][1]!, '2')
    setParams(updated)
    setError(null)
    setEditing(false)
  }

  if (editing || !me || !partner || !a || !b || !result) {
    return (
      <form onSubmit={submit} noValidate className="space-y-6">
        <section className="text-center">
          <h1 className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">相性占い</h1>
          <p className="mt-2 text-sm text-mute">ふたりの生年月日から、命式どうしの響き合いを目的別に鑑定します。</p>
          <div className="mt-3 flex justify-center">{tabs}</div>
        </section>
        <div className="grid gap-6 md:grid-cols-2">
          <section className="card">
            <h2 className="heading mb-4">あなた</h2>
            <PersonFields value={draftA} onChange={setDraftA} />
          </section>
          <section className="card">
            <h2 className="heading mb-4">お相手</h2>
            <PersonFields value={draftB} onChange={setDraftB} />
          </section>
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-[#e8705f]/15 px-3 py-2 text-sm text-[#f5b0a4]">
            {error}
          </p>
        )}
        <div className="text-center">
          <button type="submit" className="btn-primary px-10 py-3 text-base">
            相性を占う
          </button>
        </div>
      </form>
    )
  }

  const grade = gradeOf(result.total)
  const nameA = me.name || 'あなた'
  const nameB = partner.name || 'お相手'
  const best = result.items.reduce((x, y) => (y.score > x.score ? y : x))
  const worst = result.items.reduce((x, y) => (y.score < x.score ? y : x))

  return (
    <>
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-mute">
            {nameA} と {nameB} の相性
          </p>
          {tabs}
        </div>
        <div role="radiogroup" aria-label="相性を見る目的" className="mt-4 flex flex-wrap gap-2">
          {RELATION_PURPOSES.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={p === purpose}
              onClick={() => setPurpose(p)}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm transition ${
                p === purpose ? 'border-gold-400 bg-gold-400/20 text-gold-200' : 'border-white/15 text-mute hover:text-gold-200'
              }`}
            >
              {PURPOSE_TEXTS[p].name}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-mute">
          {PURPOSE_TEXTS[purpose].name}の相性：{PURPOSE_TEXTS[purpose].focus}
        </p>
        <div className="mt-4 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="mx-auto">
            <ScoreRing score={result.total} caption={`${PURPOSE_TEXTS[purpose].name}の相性`} />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">{grade.label}</h1>
            <p className="mt-1 font-serif text-lg">
              <PillarChars stem={a.chart.pillars.day.stem} branch={a.chart.pillars.day.branch} />
              <span className="mx-2 text-mute">×</span>
              <PillarChars stem={b.chart.pillars.day.stem} branch={b.chart.pillars.day.branch} />
              <span className="ml-2 font-sans text-xs text-mute">（日柱どうし）</span>
            </p>
            <p className="mt-3 text-sm sm:text-[15px]">{grade.text}</p>
            <p className="mt-2 text-sm sm:text-[15px]">
              いちばんの強みは「{RELATION_ITEM_LABELS[best.key].title}」（{best.score} 点）。
              {worst.score < 60
                ? `気をつけたいのは「${RELATION_ITEM_LABELS[worst.key].title}」（${worst.score} 点）で、ここを意識するだけで関係はぐっと楽になります。`
                : '大きな弱点のない、バランスの良い組み合わせです。'}
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <PersonSummary title="あなた" person={me} analysis={a} />
          <PersonSummary title="お相手" person={partner} analysis={b} />
        </div>
        <button
          type="button"
          className="btn-ghost mt-4"
          onClick={() => {
            setDraftA(draftFromPerson(me))
            setDraftB(draftFromPerson(partner))
            setEditing(true)
          }}
        >
          条件を変更
        </button>
      </section>

      <section className="card">
        <h2 className="heading mb-4">相性の内訳（{PURPOSE_TEXTS[purpose].name}）</h2>
        <ul className="space-y-5">
          {result.items.map((item) => {
            const text = itemText(item)
            return (
              <li key={item.key}>
                <ScoreBar
                  label={RELATION_ITEM_LABELS[item.key].title}
                  note={`${RELATION_ITEM_LABELS[item.key].sub}・重み ${item.weight}%`}
                  score={item.score}
                />
                <p className="mt-2 text-sm">
                  {text.label && <span className="mr-2 rounded-full bg-gold-400/25 px-2 py-0.5 text-xs text-gold-200">{text.label}</span>}
                  {text.text}
                </p>
                <EvidenceList items={item.evidence} />
              </li>
            )
          })}
        </ul>
        <p className="hint mt-4">総合点は、目的ごとに項目の重みを変えた加重平均です。目的を切り替えると、見る項目と重みが変わります。</p>
      </section>

      <section className="card">
        <h2 className="heading mb-4">お互いにとっての存在</h2>
        <div className="grid gap-4 text-sm sm:grid-cols-2 sm:text-[15px]">
          <div>
            <h3 className="font-serif text-lg text-gold-200">
              {nameA}から見た{nameB}：{TEN_GODS[result.aSeesB]}
            </h3>
            <p className="mt-1">{TEN_GOD_TEXTS[result.aSeesB].partner}</p>
          </div>
          <div>
            <h3 className="font-serif text-lg text-gold-200">
              {nameB}から見た{nameA}：{TEN_GODS[result.bSeesA]}
            </h3>
            <p className="mt-1">{TEN_GOD_TEXTS[result.bSeesA].partner}</p>
          </div>
        </div>
      </section>

      <Sync a={a} b={b} nameA={nameA} nameB={nameB} />

      <section className="card">
        <h2 className="heading mb-3">結果をシェア</h2>
        <ShareBar
          text={`${nameA}と${nameB}の${PURPOSE_TEXTS[purpose].name}の相性は ${result.total} 点「${grade.label}」でした。`}
          draw={() => drawCompatibilityCard(a.chart, b.chart, result.total, grade.label, [nameA, nameB])}
          fileName="shichu-aisho.png"
        />
      </section>
    </>
  )
}
