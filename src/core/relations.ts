import { mod } from './constants'

/** 干合（甲己・乙庚・丙辛・丁壬・戊癸） */
export const isStemCombine = (a: number, b: number) => mod(a - b, 10) === 5

export type BranchRelation = 'combine' | 'trine' | 'clash' | 'punish' | 'harm'

const PUNISH_PAIRS = new Set(['2-5', '5-8', '2-8', '1-10', '7-10', '1-7', '0-3'])
const SELF_PUNISH = new Set([4, 6, 9, 11])

/** 2 つの地支の関係（支合・三合(半会)・冲・刑・害）。該当するものをすべて返す */
export function branchRelations(a: number, b: number): BranchRelation[] {
  const result: BranchRelation[] = []
  if (a !== b && mod(a + b, 12) === 1) result.push('combine')
  if (a !== b && a % 4 === b % 4) result.push('trine')
  if (mod(a - b, 12) === 6) result.push('clash')
  const key = `${Math.min(a, b)}-${Math.max(a, b)}`
  if (PUNISH_PAIRS.has(key) || (a === b && SELF_PUNISH.has(a))) result.push('punish')
  if (mod(a + b, 12) === 7) result.push('harm')
  return result
}

/** いちばん強く出る関係をひとつ選ぶ（合 > 三合 > 冲 > 刑 > 害） */
export function primaryBranchRelation(a: number, b: number): BranchRelation | null {
  const all = branchRelations(a, b)
  for (const kind of ['combine', 'trine', 'clash', 'punish', 'harm'] as const) {
    if (all.includes(kind)) return kind
  }
  return null
}
