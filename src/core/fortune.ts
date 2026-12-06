import { mod, pillarFromIndex, stemElement, tenGod, twelveStage } from './constants'
import { dayPillarIndex, yearMonthPillars } from './pillars'
import { isStemCombine, primaryBranchRelation } from './relations'
import type { BranchRelation } from './relations'
import { currentSetsu, nextSetsu, setsuOfYear } from './solarTerms'
import { DAY_MS, jstWallToUtc } from './time'
import type { Chart, Pillar } from './types'

export type Period = 'day' | 'month' | 'year'

export interface DateParts {
  year: number
  month: number
  day: number
}

export interface FortuneScores {
  overall: number
  work: number
  love: number
  money: number
  health: number
}

export interface Fortune {
  period: Period
  /** その期間を司る干支 */
  pillar: Pillar
  /** 日干から見た通変星 */
  god: number
  /** 日干から見た十二運 */
  stage: number
  /** 命式の日支との関係 */
  dayRelation: BranchRelation | null
  /** 命式の月支との関係 */
  monthRelation: BranchRelation | null
  /** 日干と干合するか */
  stemCombine: boolean
  /** 空亡（天中殺）にあたるか */
  isVoid: boolean
  scores: FortuneScores
  /** その期間に取り入れたい五行 */
  luckyElement: number
}

type Category = 'work' | 'love' | 'money' | 'health'
const CATEGORIES: Category[] = ['work', 'love', 'money', 'health']

/** 通変星ごとの基礎点 [仕事, 恋愛, 金運, 健康] */
const GOD_BASE: number[][] = [
  [66, 52, 48, 70], // 比肩
  [56, 46, 38, 62], // 劫財
  [66, 76, 70, 76], // 食神
  [62, 56, 56, 50], // 傷官
  [66, 76, 80, 56], // 偏財
  [70, 70, 80, 62], // 正財
  [70, 50, 52, 42], // 偏官
  [84, 66, 62, 62], // 正官
  [56, 46, 50, 56], // 偏印
  [70, 60, 56, 76], // 印綬
]

/** 十二運のエネルギーによる加減 */
const STAGE_BONUS = [6, -2, 6, 8, 10, -2, -6, -8, -4, -10, 0, 3]

/** 日支との関係による加減 [仕事, 恋愛, 金運, 健康] */
const RELATION_BONUS: Record<BranchRelation, number[]> = {
  combine: [6, 14, 6, 6],
  trine: [8, 6, 6, 4],
  clash: [-8, -12, -6, -12],
  punish: [-6, -6, -4, -8],
  harm: [-4, -8, -4, -4],
}

/** 通変星のグループから、巡る気を和らげる（通関する）五行までの距離 */
const LUCKY_SHIFT = [1, 2, 1, 4, 0]

const clamp = (n: number) => Math.max(8, Math.min(100, Math.round(n)))

const noonUtc = (date: DateParts) => jstWallToUtc(date.year, date.month, date.day, 12)

/** 対象日の年・月・日の干支 */
export function pillarsOn(date: DateParts): Record<Period, Pillar> {
  const { year, month } = yearMonthPillars(noonUtc(date))
  return { year, month, day: pillarFromIndex(dayPillarIndex(date.year, date.month, date.day)) }
}

/** 対象日を含む期間（節月・干支年）の開始と終了（UTC ミリ秒） */
export function periodRange(period: Period, date: DateParts): { startMs: number; endMs: number } {
  const noon = noonUtc(date)
  if (period === 'day') {
    const start = jstWallToUtc(date.year, date.month, date.day)
    return { startMs: start, endMs: start + DAY_MS }
  }
  const current = currentSetsu(noon)
  if (period === 'month') return { startMs: current.utcMs, endMs: nextSetsu(noon).utcMs }
  // 干支年は立春から翌年の立春まで
  return {
    startMs: setsuOfYear(current.solarYear)[1].utcMs,
    endMs: setsuOfYear(current.solarYear + 1)[1].utcMs,
  }
}

/** 命式に対して、対象日の日運・月運・年運を求める。同じ入力なら常に同じ結果になる */
export function fortuneFor(chart: Chart, period: Period, date: DateParts): Fortune {
  const pillar = pillarsOn(date)[period]
  const dayStem = chart.dayStem
  const god = tenGod(dayStem, pillar.stem)
  const stage = twelveStage(dayStem, pillar.branch)
  const dayRelation = primaryBranchRelation(pillar.branch, chart.pillars.day.branch)
  const monthRelation = primaryBranchRelation(pillar.branch, chart.pillars.month.branch)
  const stemCombine = isStemCombine(pillar.stem, dayStem)
  const isVoid = chart.voidBranches.includes(pillar.branch)

  // 身弱なら自分を助ける比劫・印が、身強なら力を外へ流す食傷・財・官が追い風になる
  const supportive = god < 2 || god >= 8
  let strengthBonus = 0
  if (chart.strength === 'weak') strengthBonus = supportive ? 8 : -6
  if (chart.strength === 'strong') strengthBonus = supportive ? -6 : 6

  const values = CATEGORIES.map((_, i) => {
    let value = GOD_BASE[god][i] + STAGE_BONUS[stage] + strengthBonus
    if (dayRelation) value += RELATION_BONUS[dayRelation][i]
    if (isVoid) value -= 8
    return value
  })
  if (monthRelation) values[0] += RELATION_BONUS[monthRelation][0] / 2
  if (stemCombine) {
    values[0] += 4
    values[1] += 10
  }

  const [work, love, money, health] = values.map(clamp)
  const overall = clamp((work + love + money + health) / 4)
  const luckyElement = mod(stemElement(dayStem) + LUCKY_SHIFT[Math.floor(god / 2)], 5)

  return {
    period,
    pillar,
    god,
    stage,
    dayRelation,
    monthRelation,
    stemCombine,
    isVoid,
    scores: { overall, work, love, money, health },
    luckyElement,
  }
}

/** 点数を 1〜5 の星の数に直す */
export const starsOf = (score: number) => Math.max(1, Math.min(5, Math.round((score - 20) / 16) + 1))
