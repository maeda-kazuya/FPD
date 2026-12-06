import { HIDDEN_STEMS, mod, stemElement } from './constants'
import type { Pillar, Strength } from './types'

/** 蔵干の重み（余気 → 中気 → 本気） */
const HIDDEN_WEIGHTS: Record<number, number[]> = {
  1: [1],
  2: [0.3, 0.7],
  3: [0.2, 0.3, 0.5],
}

const MONTH_BRANCH_WEIGHT = 2

/**
 * 五行の点数を数える。天干は 1 点、地支は蔵干に按分して 1 点。
 * 月支は季節の気（月令）を担うので 2 倍に数える。
 */
export function countElements(pillars: { year: Pillar; month: Pillar; day: Pillar; hour: Pillar | null }): number[] {
  const scores = [0, 0, 0, 0, 0]
  const entries: [Pillar | null, number][] = [
    [pillars.year, 1],
    [pillars.month, MONTH_BRANCH_WEIGHT],
    [pillars.day, 1],
    [pillars.hour, 1],
  ]
  for (const [pillar, branchWeight] of entries) {
    if (!pillar) continue
    scores[stemElement(pillar.stem)] += 1
    const hidden = HIDDEN_STEMS[pillar.branch]
    const weights = HIDDEN_WEIGHTS[hidden.length]
    hidden.forEach((stem, i) => {
      scores[stemElement(stem)] += weights[i] * branchWeight
    })
  }
  return scores
}

/** 日主を助ける五行（比劫と印）の割合から身強・身弱を簡易判定する */
export function judgeStrength(dayStem: number, scores: number[]): { supportRatio: number; strength: Strength } {
  const self = stemElement(dayStem)
  const resource = mod(self - 1, 5)
  const total = scores.reduce((a, b) => a + b, 0)
  // 日主そのものの 1 点は除いて数える
  const support = scores[self] - 1 + scores[resource]
  const supportRatio = support / (total - 1)
  const strength: Strength = supportRatio >= 0.5 ? 'strong' : supportRatio >= 0.38 ? 'balanced' : 'weak'
  return { supportRatio, strength }
}

/** 点数を割合（合計 1）に直す */
export function elementShares(scores: number[]): number[] {
  const total = scores.reduce((a, b) => a + b, 0)
  return scores.map((s) => s / total)
}

/** いちばん多い五行・少ない五行 */
export function elementExtremes(scores: number[]): { strongest: number; weakest: number } {
  let strongest = 0
  let weakest = 0
  scores.forEach((s, i) => {
    if (s > scores[strongest]) strongest = i
    if (s < scores[weakest]) weakest = i
  })
  return { strongest, weakest }
}
