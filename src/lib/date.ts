import type { DateParts } from '../core/fortune'

const JST_OFFSET = 9 * 3600_000
const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

/** UTC の瞬間を日本時間の年月日へ */
export function jstDate(ms: number): DateParts {
  const d = new Date(ms + JST_OFFSET)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

export const todayJst = () => jstDate(Date.now())

export function addDays(date: DateParts, days: number): DateParts {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day + days))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

export const weekdayOf = (date: DateParts) =>
  WEEKDAYS[new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay()]

export const toIso = (date: DateParts) =>
  `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`

export function fromIso(text: string | null): DateParts | null {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null
  const [year, month, day] = text.split('-').map(Number)
  const d = new Date(Date.UTC(year, month - 1, day))
  if (d.getUTCMonth() !== month - 1 || year < 1900 || year > 2100) return null
  return { year, month, day }
}

export const sameDate = (a: DateParts, b: DateParts) => a.year === b.year && a.month === b.month && a.day === b.day

/** 年齢（月数）を「◯歳◯か月」に */
export function formatAge(months: number): string {
  const years = Math.floor(months / 12)
  const rest = months % 12
  return rest === 0 ? `${years}歳` : `${years}歳${rest}か月`
}
