import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { PillarChars } from '../../components/Kanshi'
import { ScoreBar, ScoreRing } from '../../components/Score'
import {
  BRANCH_KIND_TEXTS,
  ELEMENT_KIND_TEXTS,
  ITEM_LABELS,
  STEM_KIND_TEXTS,
  VOID_KIND_TEXTS,
  gradeOf,
} from '../../content/compatibility'
import { DAY_MASTERS } from '../../content/dayMaster'
import { TEN_GOD_TEXTS } from '../../content/tenGods'
import { buildChart, validateInput } from '../../core/chart'
import { compatibilityOf } from '../../core/compatibility'
import type { CompatibilityItem } from '../../core/compatibility'
import { STEMS, TEN_GODS } from '../../core/constants'
import type { Chart } from '../../core/types'
import { describePerson, personToInput, usePerson, writePerson } from '../../lib/person'
import type { Person } from '../../lib/person'
import { drawCompatibilityCard } from '../../lib/shareImage'
import { PillarTable } from '../chart/PillarTable'
import { PersonFields } from '../input/PersonFields'
import { draftFromPerson, personFromDraft } from '../input/personDraft'
import { ShareBar } from '../share/ShareBar'

function itemText(item: CompatibilityItem): { label: string; text: string } {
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

function PersonSummary({ title, person, chart }: { title: string; person: Person; chart: Chart }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs text-mute">{title}</p>
      <p className="truncate font-medium">{person.name || describePerson(person)}</p>
      <p className="text-xs text-mute">
        日干 {STEMS[chart.dayStem]}・{DAY_MASTERS[chart.dayStem].symbol}の人
      </p>
      <div className="mt-3">
        <PillarTable chart={chart} compact />
      </div>
    </div>
  )
}

export function CompatibilityPage() {
  const [params, setParams] = useSearchParams()
  const me = usePerson()
  const partner = usePerson('2')
  const [editing, setEditing] = useState(!me || !partner)
  const [draftA, setDraftA] = useState(() => draftFromPerson(me))
  const [draftB, setDraftB] = useState(() => draftFromPerson(partner))
  const [error, setError] = useState<string | null>(null)

  const charts = useMemo(
    () => (me && partner ? { a: buildChart(personToInput(me)), b: buildChart(personToInput(partner)) } : null),
    [me, partner],
  )
  const result = useMemo(() => (charts ? compatibilityOf(charts.a, charts.b) : null), [charts])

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
      const invalid = validateInput(personToInput(person))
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

  if (editing || !me || !partner || !charts || !result) {
    return (
      <form onSubmit={submit} noValidate className="space-y-6">
        <section className="text-center">
          <h1 className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">相性占い</h1>
          <p className="mt-2 text-sm text-mute">ふたりの生年月日から、命式どうしの響き合いを鑑定します。</p>
        </section>
        <div className="grid gap-6 md:grid-cols-2">
          <section className="card">
            <h2 className="heading mb-4">あなた</h2>
            <PersonFields value={draftA} onChange={setDraftA} showGender={false} />
          </section>
          <section className="card">
            <h2 className="heading mb-4">お相手</h2>
            <PersonFields value={draftB} onChange={setDraftB} showGender={false} />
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

  return (
    <>
      <section className="card">
        <p className="text-sm text-mute">
          {nameA} と {nameB} の相性
        </p>
        <div className="mt-4 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="mx-auto">
            <ScoreRing score={result.total} caption="相性" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">{grade.label}</h1>
            <p className="mt-1 font-serif text-lg">
              <PillarChars stem={charts.a.pillars.day.stem} branch={charts.a.pillars.day.branch} />
              <span className="mx-2 text-mute">×</span>
              <PillarChars stem={charts.b.pillars.day.stem} branch={charts.b.pillars.day.branch} />
              <span className="ml-2 font-sans text-xs text-mute">（日柱どうし）</span>
            </p>
            <p className="mt-3 text-sm sm:text-[15px]">{grade.text}</p>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <PersonSummary title="あなた" person={me} chart={charts.a} />
          <PersonSummary title="お相手" person={partner} chart={charts.b} />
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
        <h2 className="heading mb-4">相性の内訳</h2>
        <ul className="space-y-5">
          {result.items.map((item) => {
            const text = itemText(item)
            return (
              <li key={item.key}>
                <ScoreBar label={ITEM_LABELS[item.key].title} note={ITEM_LABELS[item.key].sub} score={item.score} />
                <p className="mt-2 text-sm">
                  <span className="mr-2 rounded-full bg-gold-400/25 px-2 py-0.5 text-xs text-gold-200">{text.label}</span>
                  {text.text}
                </p>
              </li>
            )
          })}
        </ul>
        <p className="hint mt-4">
          総合点は、日干 30%・日支 25%・五行 20%・月支 15%・空亡 10% の重みで算出しています。
        </p>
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

      <section className="card">
        <h2 className="heading mb-3">結果をシェア</h2>
        <ShareBar
          text={`${nameA}と${nameB}の相性は ${result.total} 点「${grade.label}」でした。`}
          draw={() => drawCompatibilityCard(charts.a, charts.b, result.total, grade.label, [nameA, nameB])}
          fileName="shichu-aisho.png"
        />
      </section>
    </>
  )
}
