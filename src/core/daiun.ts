import { isYang, pillarFromIndex, pillarIndex, tenGod, twelveStage } from './constants'
import { currentSetsu, nextSetsu } from './solarTerms'
import { DAY_MS } from './time'
import type { Chart, Gender, Pillar } from './types'

export interface DaiunPeriod {
  pillar: Pillar
  /** 開始年齢（月数） */
  startAgeMonths: number
  /** 開始する西暦年 */
  startYear: number
  stemGod: number
  stage: number
}

export interface Daiun {
  /** 順行なら true */
  forward: boolean
  /** 立運（最初の大運が始まる年齢）を月数で */
  startAgeMonths: number
  periods: DaiunPeriod[]
}

const PERIOD_COUNT = 9

/**
 * 大運を求める。陽年生まれの男性・陰年生まれの女性は順行、それ以外は逆行。
 * 立運は、順行なら次の節まで・逆行なら前の節までの日数を 3 で割った年数（1 日 = 4 か月）。
 */
export function buildDaiun(chart: Chart, gender: Gender): Daiun {
  const { utcMs } = chart.time
  const forward = isYang(chart.pillars.year.stem) === (gender === 'm')
  const days = forward
    ? (nextSetsu(utcMs).utcMs - utcMs) / DAY_MS
    : (utcMs - currentSetsu(utcMs).utcMs) / DAY_MS
  const startAgeMonths = Math.round(days * 4)

  const monthIndex = pillarIndex(chart.pillars.month)
  const { year, month } = chart.input
  const periods: DaiunPeriod[] = []
  for (let i = 0; i < PERIOD_COUNT; i++) {
    const pillar = pillarFromIndex(monthIndex + (forward ? i + 1 : -(i + 1)))
    const ageMonths = startAgeMonths + i * 120
    periods.push({
      pillar,
      startAgeMonths: ageMonths,
      startYear: year + Math.floor((month - 1 + ageMonths) / 12),
      stemGod: tenGod(chart.dayStem, pillar.stem),
      stage: twelveStage(chart.dayStem, pillar.branch),
    })
  }
  return { forward, startAgeMonths, periods }
}

/** ある西暦年に巡っている大運の添字（立運前なら -1） */
export function currentDaiunIndex(daiun: Daiun, year: number): number {
  let index = -1
  daiun.periods.forEach((p, i) => {
    if (p.startYear <= year) index = i
  })
  return index
}
