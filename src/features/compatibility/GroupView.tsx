import { useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { ScoreRing } from '../../components/Score'
import { gradeOf } from '../../content/compatibility'
import { GOD_GROUP_TEXTS } from '../../content/godBalance'
import { PURPOSE_TEXTS } from '../../content/relationship'
import { GOD_GROUPS } from '../../core/analysis'
import { groupOf } from '../../core/relationship'
import { describePerson, readPerson, validatePerson, writePerson } from '../../lib/person'
import type { Person } from '../../lib/person'
import { drawGroupCard } from '../../lib/shareImage'
import { analysisOf } from '../../lib/useAnalysis'
import { PersonFields } from '../input/PersonFields'
import { draftFromPerson, emptyDraft, personFromDraft } from '../input/personDraft'
import type { PersonDraft } from '../input/personDraft'
import { ShareBar } from '../share/ShareBar'

/** URL での各メンバーの接尾辞。1・2 人目は「ふたり」の相性と共通 */
const MEMBER_SUFFIXES = ['', '2', '3', '4', '5', '6']
const MIN_MEMBERS = 3
type GroupPurpose = 'work' | 'friend'

const memberName = (person: Person, i: number) => person.name || `${i + 1}人目`

/** 0〜100 点を一色の濃淡に（点が高いほど濃い金） */
const cellColor = (score: number) => `rgb(220 184 102 / ${Math.max(0.06, Math.min(0.7, (score - 35) / 75))})`

export function GroupView({ tabs }: { tabs: ReactNode }) {
  const [params, setParams] = useSearchParams()
  const membersKey = MEMBER_SUFFIXES.map((s) => params.get('d' + s) ?? '').join('|') + MEMBER_SUFFIXES.map((s) => params.get('n' + s) ?? '').join('|')
  const members = useMemo(
    () => MEMBER_SUFFIXES.map((s) => readPerson(params, s)).filter((p): p is Person => p !== null),
    // メンバーの日付・名前が変わったときだけ読み直す
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [membersKey],
  )
  const [editing, setEditing] = useState(members.length < MIN_MEMBERS)
  const [drafts, setDrafts] = useState<PersonDraft[]>(() => {
    const list = members.map((m) => draftFromPerson(m))
    while (list.length < MIN_MEMBERS) list.push(emptyDraft)
    return list
  })
  const [error, setError] = useState<string | null>(null)
  const purpose: GroupPurpose = params.get('goal') === 'friend' ? 'friend' : 'work'

  const analyses = useMemo(() => members.map(analysisOf), [members])
  const result = useMemo(() => (analyses.length >= MIN_MEMBERS ? groupOf(analyses, purpose) : null), [analyses, purpose])

  const setPurpose = (next: GroupPurpose) => {
    const updated = new URLSearchParams(params)
    updated.set('goal', next)
    setParams(updated, { replace: true })
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const people: Person[] = []
    for (const [i, draft] of drafts.entries()) {
      const person = personFromDraft(draft)
      if (!person) {
        setError(`${i + 1}人目の生年月日を選んでください`)
        return
      }
      const invalid = validatePerson(person)
      if (invalid) {
        setError(`${i + 1}人目：${invalid}`)
        return
      }
      people.push(person)
    }
    const updated = new URLSearchParams(params)
    MEMBER_SUFFIXES.forEach((suffix, i) => {
      if (people[i]) writePerson(updated, people[i], suffix)
      else for (const key of ['n', 'd', 't', 'p', 'g', 'z']) updated.delete(key + suffix)
    })
    updated.set('tab', 'group')
    setParams(updated)
    setError(null)
    setEditing(false)
  }

  if (editing || !result) {
    return (
      <form onSubmit={submit} noValidate className="space-y-6">
        <section className="text-center">
          <h1 className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">グループ相性</h1>
          <p className="mt-2 text-sm text-mute">
            {MIN_MEMBERS}〜{MEMBER_SUFFIXES.length} 人の命式から、全員の組み合わせとグループ内の役割を鑑定します。
          </p>
          <div className="mt-3 flex justify-center">{tabs}</div>
        </section>
        <div className="grid gap-6 md:grid-cols-2">
          {drafts.map((draft, i) => (
            <section key={i} className="card">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="heading">{i + 1}人目</h2>
                {drafts.length > MIN_MEMBERS && (
                  <button type="button" className="cursor-pointer text-xs text-mute underline underline-offset-2 hover:text-gold-200" onClick={() => setDrafts(drafts.filter((_, j) => j !== i))}>
                    外す
                  </button>
                )}
              </div>
              <PersonFields value={draft} onChange={(next) => setDrafts(drafts.map((d, j) => (j === i ? next : d)))} showGender={false} />
            </section>
          ))}
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-[#e8705f]/15 px-3 py-2 text-sm text-[#f5b0a4]">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          {drafts.length < MEMBER_SUFFIXES.length && (
            <button type="button" className="btn-ghost" onClick={() => setDrafts([...drafts, emptyDraft])}>
              ＋ メンバーを追加
            </button>
          )}
          <button type="submit" className="btn-primary px-10 py-3 text-base">
            グループ相性を占う
          </button>
        </div>
      </form>
    )
  }

  const names = members.map(memberName)
  const grade = gradeOf(result.average)
  const roleCounts = GOD_GROUPS.map((_, g) => result.roles.filter((r) => r === g).length)
  const missing = GOD_GROUPS.map((_, g) => g).filter((g) => roleCounts[g] === 0)
  const crowded = GOD_GROUPS.map((_, g) => g).filter((g) => roleCounts[g] >= 2)
  const pairText = ([i, j]: [number, number]) => `${names[i]} × ${names[j]}（${result.matrix[i][j]} 点）`

  return (
    <>
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-mute">{members.length} 人のグループ相性</p>
          {tabs}
        </div>
        <div role="radiogroup" aria-label="グループの目的" className="mt-4 flex flex-wrap gap-2">
          {(['work', 'friend'] as const).map((p) => (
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
              {p === 'work' ? '仕事のチーム' : '友人グループ'}
            </button>
          ))}
        </div>
        <div className="mt-5 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="mx-auto">
            <ScoreRing score={result.average} caption="平均の相性" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-gold-200">{grade.label}</h1>
            <p className="mt-2 text-sm sm:text-[15px]">
              いちばんの好相性は <span className="text-gold-200">{pairText(result.best)}</span>
              。{result.matrix[result.hardest[0]][result.hardest[1]]! < 60 ? (
                <>
                  歩調を合わせる工夫が要るのは <span className="text-gold-200">{pairText(result.hardest)}</span>
                  で、間に別のメンバーが入ると関係がなめらかになります。
                </>
              ) : (
                '大きく相性の悪い組み合わせはなく、まとまりやすいグループです。'
              )}
            </p>
          </div>
        </div>
        <button type="button" className="btn-ghost mt-4" onClick={() => setEditing(true)}>
          メンバーを変更
        </button>
      </section>

      <section className="card">
        <h2 className="heading mb-2">相性の一覧（{PURPOSE_TEXTS[purpose].name}）</h2>
        <p className="text-sm text-mute">ふたりずつの相性です。色が濃いほど相性が良い組み合わせです。</p>
        <div className="mt-4 overflow-x-auto">
          <table className="mx-auto border-separate border-spacing-0.5 text-center text-sm">
            <thead>
              <tr>
                <th />
                {names.map((n) => (
                  <th key={n} scope="col" className="max-w-20 truncate px-1 pb-1 text-xs font-normal text-mute">
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.matrix.map((row, i) => (
                <tr key={i}>
                  <th scope="row" className="max-w-24 truncate pr-2 text-right text-xs font-normal text-mute">
                    {names[i]}
                  </th>
                  {row.map((score, j) =>
                    score === null ? (
                      <td key={j} className="h-11 w-12 rounded-md bg-white/[0.03] text-mute sm:w-16" aria-label="同じ人">
                        —
                      </td>
                    ) : (
                      <td
                        key={j}
                        title={`${names[i]} × ${names[j]}：${score} 点`}
                        className="h-11 w-12 rounded-md font-serif text-base text-ink tabular-nums sm:w-16"
                        style={{ backgroundColor: cellColor(score) }}
                      >
                        {score}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-center gap-2 text-xs text-mute" aria-hidden="true">
          <span>低い</span>
          <span className="h-2 w-32 rounded-full" style={{ background: `linear-gradient(to right, ${cellColor(35)}, ${cellColor(100)})` }} />
          <span>高い</span>
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-2">グループ内の役割</h2>
        <p className="text-sm text-mute">それぞれの命式でいちばん強い資質（通変星のグループ）から、自然と担いやすい役割を出しています。</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {members.map((m, i) => {
            const role = result.roles[i]
            return (
              <li key={i} className="rounded-xl bg-white/[0.04] p-3 text-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{names[i]}</span>
                  <span className="shrink-0 rounded-full bg-gold-400/25 px-2 py-0.5 text-xs text-gold-200">{GOD_GROUP_TEXTS[role].role}</span>
                </div>
                <p className="mt-1 text-xs text-mute">
                  {describePerson(m)}・資質「{GOD_GROUPS[role]}」＝{GOD_GROUP_TEXTS[role].trait}
                </p>
              </li>
            )
          })}
        </ul>
        <div className="mt-4 space-y-2 text-sm sm:text-[15px]">
          {missing.length > 0 && (
            <p>
              <span className="text-gold-300">足りない役割：</span>
              {missing.map((g) => `${GOD_GROUP_TEXTS[g].role}（${GOD_GROUP_TEXTS[g].trait}）`).join('、')}。誰かが意識して分担すると、グループの弱点を補えます。
            </p>
          )}
          {crowded.length > 0 && (
            <p>
              <span className="text-gold-300">重なっている役割：</span>
              {crowded.map((g) => `${GOD_GROUP_TEXTS[g].role}（${roleCounts[g]} 人）`).join('・')}。
              同じ役割の人どうしは主導権がぶつかりやすいので、担当範囲をはっきり分けましょう。
            </p>
          )}
        </div>
      </section>

      <section className="card">
        <h2 className="heading mb-3">結果をシェア</h2>
        <ShareBar
          text={`${names.join('・')}のグループ相性は平均 ${result.average} 点「${grade.label}」でした。`}
          draw={() => drawGroupCard(names, result.average, [names[result.best[0]], names[result.best[1]]], purpose === 'work' ? '仕事' : '友人')}
          fileName="shichu-group.png"
        />
      </section>
    </>
  )
}
