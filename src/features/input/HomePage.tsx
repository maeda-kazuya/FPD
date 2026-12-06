import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { validateInput } from '../../core/chart'
import { describePerson, personQuery, personToInput, usePerson } from '../../lib/person'
import { removeProfile, useProfiles } from '../../lib/storage'
import { PersonFields } from './PersonFields'
import { draftFromPerson, personFromDraft } from './personDraft'

const FEATURES = [
  { title: '命式と性格', text: '生まれた瞬間の干支から、あなたの本質・才能・五行のバランスを読み解きます。' },
  { title: '日運・月運・年運', text: '今日・今月・今年の運気の流れを、仕事・恋愛・金運・健康に分けてお伝えします。' },
  { title: '大運', text: '10 年ごとに切り替わる人生の大きな流れを、タイムラインで確認できます。' },
  { title: '相性占い', text: 'ふたりの命式を重ね合わせ、心の結びつきや補い合う関係を点数で表します。' },
]

export function HomePage() {
  const navigate = useNavigate()
  const current = usePerson()
  const profiles = useProfiles()
  const [draft, setDraft] = useState(() => draftFromPerson(current))
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const person = personFromDraft(draft)
    if (!person) {
      setError('生年月日を選んでください')
      return
    }
    const invalid = validateInput(personToInput(person))
    if (invalid) {
      setError(invalid)
      return
    }
    navigate({ pathname: '/chart', search: personQuery(person) })
  }

  return (
    <>
      <section className="pt-4 pb-2 text-center">
        <p className="text-sm tracking-[0.4em] text-gold-400">四柱推命</p>
        <h1 className="mt-2 font-serif text-3xl leading-snug font-semibold text-gold-200 sm:text-4xl">
          生まれた日が語る、
          <br className="sm:hidden" />
          あなたの物語
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm text-mute">
          生年月日から命式を割り出し、性格・運勢・相性を鑑定します。出生時刻と出生地がわかれば、真太陽時に補正した本格的な四柱で占えます。
        </p>
      </section>

      <form onSubmit={submit} className="card mx-auto max-w-xl" noValidate>
        <h2 className="heading mb-4">鑑定する人</h2>
        <PersonFields value={draft} onChange={setDraft} />
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-[#e8705f]/15 px-3 py-2 text-sm text-[#f5b0a4]">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary mt-6 w-full py-3 text-base">
          命式を鑑定する
        </button>
      </form>

      {profiles.length > 0 && (
        <section className="card mx-auto max-w-xl">
          <h2 className="heading mb-3">保存したプロフィール</h2>
          <ul className="divide-y divide-white/10">
            {profiles.map((profile) => (
              <li key={profile.id} className="flex items-center justify-between gap-3 py-2.5">
                <Link
                  to={{ pathname: '/chart', search: personQuery(profile) }}
                  className="min-w-0 flex-1 hover:text-gold-200"
                >
                  <span className="block truncate font-medium">{profile.name || '名前なし'}</span>
                  <span className="block text-xs text-mute">{describePerson(profile)}</span>
                </Link>
                <button
                  type="button"
                  className="rounded-full px-3 py-1 text-xs text-mute hover:bg-white/10 hover:text-ink"
                  onClick={() => removeProfile(profile.id)}
                  aria-label={`${profile.name || describePerson(profile)} を削除`}
                >
                  削除
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        {FEATURES.map((feature) => (
          <div key={feature.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h3 className="font-serif text-lg text-gold-300">{feature.title}</h3>
            <p className="mt-1 text-sm text-mute">{feature.text}</p>
          </div>
        ))}
      </section>
    </>
  )
}
