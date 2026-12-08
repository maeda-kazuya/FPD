import { HIDDEN_STEMS, activeHiddenIndex, pillarFromIndex, tenGod, twelveStage, voidBranches } from './constants'
import { countElements, judgeStrength } from './elements'
import { dayHourPillars, dayPillarIndex, monthPillarOf, yearMonthPillars } from './pillars'
import { currentSetsu, nextSetsu, setsuBetween } from './solarTerms'
import { DAY_MS, jstStandardWall, jstWallToUtc, localMeanWall, tokyoOffsetMs } from './time'
import type { BirthInput, Chart, Pillar, PillarDetail } from './types'

export const MIN_YEAR = 1900
export const MAX_YEAR = 2100

const JST_OFFSET_MS = 9 * 60 * 60 * 1000

function detail(pillar: Pillar, dayStem: number, isDay: boolean, elapsedDays: number): PillarDetail {
  const hidden = HIDDEN_STEMS[pillar.branch]
  const activeIndex = activeHiddenIndex(pillar.branch, elapsedDays)
  return {
    ...pillar,
    stemGod: isDay ? null : tenGod(dayStem, pillar.stem),
    hidden,
    activeIndex,
    active: hidden[activeIndex],
    branchGod: tenGod(dayStem, hidden[activeIndex]),
    stage: twelveStage(dayStem, pillar.branch),
  }
}

export function validateInput(input: BirthInput): string | null {
  const { year, month, day, hour, minute } = input
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    return `生まれ年は ${MIN_YEAR}〜${MAX_YEAR} 年の範囲で入力してください`
  }
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return '存在しない日付です'
  }
  if (hour !== undefined) {
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) return '時刻が正しくありません'
    if (minute !== undefined && (!Number.isInteger(minute) || minute < 0 || minute > 59)) {
      return '時刻が正しくありません'
    }
  }
  if (input.longitude !== undefined && (input.longitude < -180 || input.longitude > 180)) {
    return '経度が正しくありません'
  }
  return null
}

/** 入力から命式を組み立てる。UI が呼ぶ唯一の入口 */
export function buildChart(input: BirthInput): Chart {
  const error = validateInput(input)
  if (error) throw new Error(error)

  const hasTime = input.hour !== undefined
  const lateZiNextDay = input.lateZiNextDay ?? false
  const utcMs = jstWallToUtc(input.year, input.month, input.day, input.hour ?? 12, input.minute ?? 0)
  const dst = tokyoOffsetMs(utcMs) !== JST_OFFSET_MS

  const { year, month } = yearMonthPillars(utcMs)
  let day: Pillar
  let hour: Pillar | null = null
  let wall = null
  let correctionMinutes = 0
  const trueSolar = hasTime && input.longitude !== undefined

  if (hasTime) {
    wall = trueSolar ? localMeanWall(utcMs, input.longitude!) : jstStandardWall(utcMs)
    const inputAsUtc = Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute ?? 0)
    const wallAsUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute)
    correctionMinutes = Math.round((wallAsUtc - inputAsUtc) / 60_000)
    const result = dayHourPillars(wall, lateZiNextDay)
    day = result.day
    hour = result.hour
  } else {
    day = pillarFromIndex(dayPillarIndex(input.year, input.month, input.day))
  }

  // 時刻不明で当日に節入りがあると、月柱（立春なら年柱も）が時刻次第で変わる
  let ambiguousMonth: Chart['ambiguousMonth'] = null
  if (!hasTime) {
    const dayStart = jstWallToUtc(input.year, input.month, input.day)
    const term = setsuBetween(dayStart, dayStart + DAY_MS)
    if (term) {
      ambiguousMonth = {
        termName: term.name,
        termUtcMs: term.utcMs,
        before: monthPillarOf(currentSetsu(term.utcMs - 1)),
        after: monthPillarOf(term),
      }
    }
  }

  // 月律分野蔵干: 生まれた瞬間が、直前の節入りから何日たっているか
  const setsu = currentSetsu(utcMs)
  const next = nextSetsu(utcMs)
  const elapsedDays = (utcMs - setsu.utcMs) / DAY_MS

  const dayStem = day.stem
  const pillars = {
    year: detail(year, dayStem, false, elapsedDays),
    month: detail(month, dayStem, false, elapsedDays),
    day: detail(day, dayStem, true, elapsedDays),
    hour: hour ? detail(hour, dayStem, false, elapsedDays) : null,
  }
  const elements = countElements(pillars)
  const { supportRatio, strength } = judgeStrength(dayStem, elements)

  return {
    input,
    pillars,
    dayStem,
    voidBranches: voidBranches(day),
    elements,
    supportRatio,
    strength,
    time: { utcMs, hasTime, dst, wall, correctionMinutes, trueSolar },
    zokan: { setsuName: setsu.name, setsuUtcMs: setsu.utcMs, nextSetsuName: next.name, nextSetsuUtcMs: next.utcMs, elapsedDays },
    ambiguousMonth,
  }
}
