import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { validateInput } from '../core/chart'
import type { BirthInput, Gender } from '../core/types'
import { prefectureByCode } from '../data/prefectures'
import { toIso, todayJst } from './date'

/** 鑑定する人。URL クエリと localStorage にこの形で持つ */
export interface Person {
  name?: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM（不明なら省略） */
  time?: string
  /** 出生地の都道府県コード */
  pref?: number
  gender?: Gender
  /** true なら 23 時（子の刻）から翌日の日柱にする（既定は 0 時切替） */
  late?: boolean
}

export function personToInput(person: Person): BirthInput {
  const [year, month, day] = person.date.split('-').map(Number)
  const input: BirthInput = { year, month, day, gender: person.gender, lateZiNextDay: Boolean(person.late) }
  if (person.time) {
    const [hour, minute] = person.time.split(':').map(Number)
    input.hour = hour
    input.minute = minute
    input.longitude = prefectureByCode(person.pref)?.longitude
  }
  return input
}

/** URL クエリから人を読む。suffix は 2 人目なら '2' */
export function readPerson(params: URLSearchParams, suffix = ''): Person | null {
  const date = params.get('d' + suffix)
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const person: Person = { date }
  const name = params.get('n' + suffix)
  if (name) person.name = name.slice(0, 20)
  const time = params.get('t' + suffix)
  if (time && /^\d{2}:\d{2}$/.test(time)) person.time = time
  const pref = Number(params.get('p' + suffix))
  if (prefectureByCode(pref)) person.pref = pref
  const gender = params.get('g' + suffix)
  if (gender === 'm' || gender === 'f') person.gender = gender
  // z=1 は 23 時切替。以前の URL の z=0（0 時切替）は、いまの既定と同じなので何もしない
  if (params.get('z' + suffix) === '1') person.late = true
  return validatePerson(person) ? null : person
}

/** 入力の検証。計算エンジンの範囲に加え、生年月日が今日（日本時間）より後でないかを見る */
export function validatePerson(person: Person): string | null {
  const invalid = validateInput(personToInput(person))
  if (invalid) return invalid
  if (person.date > toIso(todayJst())) return '未来の日付は選べません'
  return null
}

export function writePerson(params: URLSearchParams, person: Person, suffix = ''): URLSearchParams {
  for (const key of ['n', 'd', 't', 'p', 'g', 'z']) params.delete(key + suffix)
  params.set('d' + suffix, person.date)
  if (person.name) params.set('n' + suffix, person.name)
  if (person.time) params.set('t' + suffix, person.time)
  if (person.time && person.pref) params.set('p' + suffix, String(person.pref))
  if (person.gender) params.set('g' + suffix, person.gender)
  if (person.late) params.set('z' + suffix, '1')
  return params
}

export const personQuery = (person: Person) => writePerson(new URLSearchParams(), person).toString()

/** URL に載っている人（いなければ null） */
export function usePerson(suffix = ''): Person | null {
  const [params] = useSearchParams()
  const key = ['n', 'd', 't', 'p', 'g', 'z'].map((k) => params.get(k + suffix) ?? '').join('|')
  // key が変わらない限り同じオブジェクトを返し、下流の再計算を避ける
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => readPerson(params, suffix), [key, suffix])
}

export function describePerson(person: Person): string {
  const [y, m, d] = person.date.split('-').map(Number)
  const parts = [`${y}年${m}月${d}日`]
  if (person.time) parts.push(person.time)
  const pref = person.time ? prefectureByCode(person.pref) : undefined
  if (pref) parts.push(pref.name)
  return parts.join(' ')
}
