import { Body, Equator, Observer, SiderealTime } from 'astronomy-engine'
import type { WallTime } from './types'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
export const DAY_MS = 24 * HOUR
const JST_OFFSET = 9 * HOUR

const tokyoFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tokyo',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
})

/** その瞬間の日本の法定時刻と UTC の差（ミリ秒）。夏時間（1948–1951）は +10 時間 */
export function tokyoOffsetMs(utcMs: number): number {
  const year = new Date(utcMs + JST_OFFSET).getUTCFullYear()
  // 夏時間があったのは 1948–1951 年だけ。それ以外は Intl を引かずに済ませる
  if (year < 1948 || year > 1951) return JST_OFFSET
  const parts: Record<string, number> = {}
  for (const part of tokyoFormat.formatToParts(new Date(utcMs))) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value)
  }
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
  return asUtc - Math.floor(utcMs / 1000) * 1000
}

/** 日本の壁時計（当時の法定時刻）を UTC ミリ秒へ */
export function jstWallToUtc(year: number, month: number, day: number, hour = 0, minute = 0): number {
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute)
  const first = wallAsUtc - tokyoOffsetMs(wallAsUtc - JST_OFFSET)
  // 切替の境目では 1 回目の推定がずれるので、求めた瞬間のオフセットで引き直す
  return wallAsUtc - tokyoOffsetMs(first)
}

/** ミリ秒値の UTC フィールドを壁時計として読む */
export function wallFromMs(ms: number): WallTime {
  const d = new Date(ms)
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  }
}

/** UTC の瞬間を日本標準時（夏時間なし・UTC+9）の壁時計へ */
export const jstStandardWall = (utcMs: number) => wallFromMs(utcMs + JST_OFFSET)

const geocenter = new Observer(0, 0, 0)

/** 均時差（分）。視太陽時 − 平均太陽時（命式の計算には使わない。解説と検証用） */
export function equationOfTimeMinutes(utcMs: number): number {
  const date = new Date(utcMs)
  const sun = Equator(Body.Sun, date, geocenter, true, true)
  const greenwichHourAngle = SiderealTime(date) - sun.ra
  const universalHours = (((utcMs % DAY_MS) + DAY_MS) % DAY_MS) / HOUR
  const hours = greenwichHourAngle + 12 - universalHours
  return ((((hours + 12) % 24) + 24) % 24 - 12) * 60
}

/**
 * 東経 longitude の地点の地方時（地方平均時）の壁時計。
 * 日本で一般的な方式に合わせ、経度差だけを補正し、均時差は加えない。
 */
export function localMeanWall(utcMs: number, longitude: number): WallTime {
  const shift = (longitude / 15) * HOUR
  return wallFromMs(Math.round((utcMs + shift) / MINUTE) * MINUTE)
}

/** 暦日のユリウス通日（正午時点の値） */
export const julianDayNumber = (year: number, month: number, day: number) =>
  Math.round(Date.UTC(year, month - 1, day) / DAY_MS) + 2440588
