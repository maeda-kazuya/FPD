import { isStemClash, pillarYojinValue } from './analysis'
import type { Analysis } from './analysis'
import { twelveStage } from './constants'
import { MAX_YEAR } from './chart'
import { STAGE_BONUS, daiunOf, daiunPillarAt, fortuneFor } from './fortune'
import { primaryBranchRelation } from './relations'
import type { Pillar } from './types'

export type TurningPoint = 'daiunChange' | 'dayClash' | 'daiunClash'

export interface LifePoint {
  age: number
  year: number
  /** その年の運気（大運の基調と年運を合わせたもの） */
  score: number
  /** 年運の総合点 */
  annual: number
  /** 大運の基調点 */
  base: number
  /** 巡っている大運の添字（立運前は -1） */
  daiunIndex: number
  turning: TurningPoint[]
}

export const LIFE_MAX_AGE = 90

const clamp = (n: number) => Math.max(5, Math.min(100, Math.round(n)))

/** 大運の基調点。用神との相性と十二運の勢いで決める */
export function daiunBaseScore(analysis: Analysis, pillar: Pillar): number {
  const stage = twelveStage(analysis.chart.dayStem, pillar.branch)
  return 60 + pillarYojinValue(analysis, pillar.stem, pillar.branch) * 16 + STAGE_BONUS[stage] * 0.8
}

/**
 * 0〜90 歳の年ごとの運気。大運の向きは性別で決まるので、性別がなければ null。
 * その年の運気 = 大運の基調 55% ＋ 年運 45%
 */
const cache = new WeakMap<Analysis, LifePoint[] | null>()

export function lifeGraph(analysis: Analysis): LifePoint[] | null {
  if (!cache.has(analysis)) cache.set(analysis, computeLifeGraph(analysis))
  return cache.get(analysis)!
}

function computeLifeGraph(analysis: Analysis): LifePoint[] | null {
  const { chart } = analysis
  const daiun = daiunOf(chart)
  if (!daiun) return null
  const birthYear = chart.input.year
  const points: LifePoint[] = []
  let previousIndex = -2
  for (let age = 0; age <= LIFE_MAX_AGE; age++) {
    const year = birthYear + age
    if (year > MAX_YEAR) break
    const date = { year, month: 7, day: 1 }
    const fortune = fortuneFor(analysis, 'year', date)
    const daiunPillar = daiunPillarAt(chart, date) ?? chart.pillars.month
    const base = daiunBaseScore(analysis, daiunPillar)
    let daiunIndex = -1
    daiun.periods.forEach((period, i) => {
      if (period.startYear <= year) daiunIndex = i
    })
    const turning: TurningPoint[] = []
    if (previousIndex !== -2 && daiunIndex !== previousIndex) turning.push('daiunChange')
    const dayPillar = chart.pillars.day
    if (
      isStemClash(fortune.pillar.stem, dayPillar.stem) &&
      primaryBranchRelation(fortune.pillar.branch, dayPillar.branch) === 'clash'
    ) {
      turning.push('dayClash')
    }
    if (fortune.daiunOverlap === 'tenkoku') turning.push('daiunClash')
    previousIndex = daiunIndex
    points.push({
      age,
      year,
      score: clamp(base * 0.55 + fortune.scores.overall * 0.45),
      annual: fortune.scores.overall,
      base: Math.round(base),
      daiunIndex,
      turning,
    })
  }
  return points
}
