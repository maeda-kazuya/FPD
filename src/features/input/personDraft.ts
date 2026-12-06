import type { Gender } from '../../core/types'
import type { Person } from '../../lib/person'

/** フォームの編集中の値。未入力を表せるよう、すべて文字列で持つ */
export interface PersonDraft {
  name: string
  year: string
  month: string
  day: string
  timeKnown: boolean
  time: string
  pref: string
  gender: '' | Gender
  midnight: boolean
}

export const emptyDraft: PersonDraft = {
  name: '',
  year: '',
  month: '',
  day: '',
  timeKnown: false,
  time: '12:00',
  pref: '',
  gender: '',
  midnight: false,
}

export function draftFromPerson(person: Person | null): PersonDraft {
  if (!person) return emptyDraft
  const [year, month, day] = person.date.split('-').map((n) => String(Number(n)))
  return {
    name: person.name ?? '',
    year,
    month,
    day,
    timeKnown: Boolean(person.time),
    time: person.time ?? '12:00',
    pref: person.pref ? String(person.pref) : '',
    gender: person.gender ?? '',
    midnight: Boolean(person.midnight),
  }
}

export function personFromDraft(draft: PersonDraft): Person | null {
  if (!draft.year || !draft.month || !draft.day) return null
  const person: Person = {
    date: `${draft.year.padStart(4, '0')}-${draft.month.padStart(2, '0')}-${draft.day.padStart(2, '0')}`,
  }
  if (draft.name.trim()) person.name = draft.name.trim()
  if (draft.timeKnown && /^\d{2}:\d{2}$/.test(draft.time)) {
    person.time = draft.time
    if (draft.pref) person.pref = Number(draft.pref)
  }
  if (draft.gender) person.gender = draft.gender
  if (draft.midnight) person.midnight = true
  return person
}
