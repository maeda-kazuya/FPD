import { mod, stemElement, tenGod } from './constants'
import { elementExtremes, elementShares } from './elements'
import { isStemCombine, primaryBranchRelation } from './relations'
import type { BranchRelation } from './relations'
import type { Chart } from './types'

export type StemKind = 'combine' | 'generate' | 'same' | 'control'
export type BranchKind = BranchRelation | 'same' | 'none'
export type ElementKind = 'both' | 'one' | 'none'
export type VoidKind = 'shared' | 'none' | 'oneWay' | 'mutual'

export type CompatibilityItem =
  | { key: 'dayStem'; kind: StemKind; score: number; weight: number }
  | { key: 'dayBranch' | 'monthBranch'; kind: BranchKind; score: number; weight: number }
  | { key: 'elements'; kind: ElementKind; score: number; weight: number }
  | { key: 'void'; kind: VoidKind; score: number; weight: number }

export interface Compatibility {
  /** 総合点 0–100 */
  total: number
  items: CompatibilityItem[]
  /** A から見た B の通変星 */
  aSeesB: number
  /** B から見た A の通変星 */
  bSeesA: number
}

const STEM_SCORE: Record<StemKind, number> = { combine: 100, generate: 82, same: 68, control: 45 }

const BRANCH_SCORE: Record<BranchKind, number> = {
  combine: 100,
  trine: 86,
  same: 66,
  none: 60,
  harm: 42,
  punish: 36,
  clash: 30,
}

function stemKind(a: number, b: number): StemKind {
  if (isStemCombine(a, b)) return 'combine'
  const relation = mod(stemElement(b) - stemElement(a), 5)
  if (relation === 0) return 'same'
  return relation === 1 || relation === 4 ? 'generate' : 'control'
}

function branchKind(a: number, b: number): BranchKind {
  // 同じ支どうしは自刑であっても「似た者同士」として扱う
  if (a === b) return 'same'
  return primaryBranchRelation(a, b) ?? 'none'
}

/** 相手が自分の足りない五行をどれだけ持っているか（0〜2 段階） */
function supplies(receiver: Chart, giver: Chart): number {
  const { weakest } = elementExtremes(receiver.elements)
  const share = elementShares(giver.elements)[weakest]
  return share >= 0.25 ? 2 : share >= 0.15 ? 1 : 0
}

/** 2 人の命式から相性を採点する。A と B を入れ替えても総合点は変わらない */
export function compatibilityOf(a: Chart, b: Chart): Compatibility {
  const dayStem = stemKind(a.dayStem, b.dayStem)
  const dayBranch = branchKind(a.pillars.day.branch, b.pillars.day.branch)
  const monthBranch = branchKind(a.pillars.month.branch, b.pillars.month.branch)

  const given = supplies(a, b) + supplies(b, a)
  const elementKind: ElementKind = given >= 3 ? 'both' : given >= 1 ? 'one' : 'none'
  const elementScore = 50 + given * 12.5

  const aInB = b.voidBranches.includes(a.pillars.day.branch)
  const bInA = a.voidBranches.includes(b.pillars.day.branch)
  const sharedVoid = a.voidBranches[0] === b.voidBranches[0]
  let voidKind: VoidKind = 'none'
  let voidScore = 70
  if (aInB && bInA) {
    voidKind = 'mutual'
    voidScore = 35
  } else if (aInB || bInA) {
    voidKind = 'oneWay'
    voidScore = 50
  } else if (sharedVoid) {
    voidKind = 'shared'
    voidScore = 92
  }

  const items: CompatibilityItem[] = [
    { key: 'dayStem', kind: dayStem, score: STEM_SCORE[dayStem], weight: 30 },
    { key: 'dayBranch', kind: dayBranch, score: BRANCH_SCORE[dayBranch], weight: 25 },
    { key: 'monthBranch', kind: monthBranch, score: BRANCH_SCORE[monthBranch], weight: 15 },
    { key: 'elements', kind: elementKind, score: elementScore, weight: 20 },
    { key: 'void', kind: voidKind, score: voidScore, weight: 10 },
  ]
  const total = Math.round(items.reduce((sum, item) => sum + item.score * item.weight, 0) / 100)

  return {
    total,
    items,
    aSeesB: tenGod(a.dayStem, b.dayStem),
    bSeesA: tenGod(b.dayStem, a.dayStem),
  }
}
