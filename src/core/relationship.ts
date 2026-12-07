import { GOD_GROUPS, PILLAR_LABELS, presentPillars, tokaBranch, koenBranch } from './analysis'
import type { Analysis, Evidence } from './analysis'
import { compatibilityOf } from './compatibility'
import type { CompatibilityItem } from './compatibility'
import { elementShares } from './elements'
import { fortuneFor } from './fortune'
import { lifeGraph } from './lifeGraph'
import { branchRelations, isStemCombine } from './relations'
import { MAX_YEAR } from './chart'

export type RelationPurpose = 'love' | 'marriage' | 'work' | 'friend'

export type ItemKey =
  | 'dayStem'
  | 'dayBranch'
  | 'monthBranch'
  | 'elements'
  | 'void'
  | 'cross'
  | 'yojin'
  | 'romance'
  | 'roles'

export interface RelationItem {
  key: ItemKey
  score: number
  weight: number
  /** 基本の相性（compatibilityOf）から来た項目の種類 */
  base?: CompatibilityItem
  evidence: Evidence[]
}

export interface Relationship {
  purpose: RelationPurpose
  total: number
  items: RelationItem[]
  aSeesB: number
  bSeesA: number
}

const WEIGHTS: Record<RelationPurpose, Partial<Record<ItemKey, number>>> = {
  love: { dayStem: 25, dayBranch: 20, romance: 15, elements: 10, yojin: 10, cross: 10, monthBranch: 5, void: 5 },
  marriage: { dayBranch: 25, dayStem: 20, yojin: 15, elements: 10, cross: 10, romance: 10, monthBranch: 5, void: 5 },
  work: { monthBranch: 20, roles: 20, yojin: 15, dayStem: 15, cross: 10, elements: 10, dayBranch: 5, void: 5 },
  friend: { dayStem: 20, monthBranch: 15, roles: 15, dayBranch: 15, cross: 15, elements: 10, void: 10 },
}

const clamp = (n: number, lo = 10, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)))

/** 全柱どうしの干合・支合・三合（良い結びつき）と、冲・刑・害（ぶつかり）を数える */
function crossPillars(a: Analysis, b: Analysis): RelationItem {
  let good = 0
  let hard = 0
  const evidence: Evidence[] = []
  for (const [ka, pa] of presentPillars(a.chart)) {
    for (const [kb, pb] of presentPillars(b.chart)) {
      const label = `あなたの${PILLAR_LABELS[ka]} × お相手の${PILLAR_LABELS[kb]}`
      if (isStemCombine(pa.stem, pb.stem)) {
        good++
        evidence.push({ label, detail: '天干が干合' })
      }
      for (const relation of branchRelations(pa.branch, pb.branch)) {
        if (pa.branch === pb.branch) continue
        if (relation === 'combine' || relation === 'trine') {
          good++
          evidence.push({ label, detail: relation === 'combine' ? '地支が支合' : '地支が三合' })
        } else {
          hard++
          evidence.push({ label, detail: { clash: '地支が冲', punish: '地支が刑', harm: '地支が害' }[relation] })
        }
      }
    }
  }
  return { key: 'cross', score: clamp(60 + good * 7 - hard * 6), weight: 0, evidence: evidence.slice(0, 8) }
}

/** 相手が、自分の用神の五行をどれだけ持っているか */
function yojinSupply(a: Analysis, b: Analysis): RelationItem {
  const level = (receiver: Analysis, giver: Analysis) => {
    const share = elementShares(giver.chart.elements)[receiver.yojin.useful]
    return share >= 0.25 ? 2 : share >= 0.15 ? 1 : 0
  }
  const ab = level(a, b)
  const ba = level(b, a)
  const names = ['少ない', 'ほどよく持つ', 'たっぷり持つ']
  return {
    key: 'yojin',
    score: clamp(45 + (ab + ba) * 13.75),
    weight: 0,
    evidence: [
      { label: `あなたの用神「${'木火土金水'[a.yojin.useful]}」`, detail: `お相手の命式に${names[ab]}` },
      { label: `お相手の用神「${'木火土金水'[b.yojin.useful]}」`, detail: `あなたの命式に${names[ba]}` },
    ],
  }
}

/** 恋愛の星（桃花・紅艶）が、相手の命式に出ているか */
function romance(a: Analysis, b: Analysis): RelationItem {
  const evidence: Evidence[] = []
  const check = (from: Analysis, to: Analysis, who: string, whom: string) => {
    const branches = presentPillars(to.chart).map(([, p]) => p.branch)
    const toka = [from.chart.pillars.year.branch, from.chart.pillars.day.branch].map(tokaBranch)
    if (toka.some((t) => branches.includes(t))) evidence.push({ label: `${who}の桃花`, detail: `${whom}の命式にある` })
    if (branches.includes(koenBranch(from.chart.dayStem))) evidence.push({ label: `${who}の紅艶`, detail: `${whom}の命式にある` })
  }
  check(a, b, 'あなた', 'お相手')
  check(b, a, 'お相手', 'あなた')
  return { key: 'romance', score: clamp(55 + evidence.length * 15), weight: 0, evidence }
}

/** 資質（最も強い通変星グループ）の組み合わせ。補い合うほど仕事向き、似ているほど友人向き */
const COMPLEMENT = new Set(['2-3', '1-2', '0-4', '3-4', '1-4'])

function roles(a: Analysis, b: Analysis, purpose: RelationPurpose): RelationItem {
  const ga = a.godBalance.dominant
  const gb = b.godBalance.dominant
  const key = `${Math.min(ga, gb)}-${Math.max(ga, gb)}`
  let score: number
  if (ga === gb) score = purpose === 'friend' ? 82 : 58
  else if (COMPLEMENT.has(key)) score = purpose === 'friend' ? 70 : 92
  else score = 70
  return {
    key: 'roles',
    score,
    weight: 0,
    evidence: [
      { label: 'あなたの強い資質', detail: GOD_GROUPS[ga] },
      { label: 'お相手の強い資質', detail: GOD_GROUPS[gb] },
    ],
  }
}

/** 目的別の相性。A と B を入れ替えても総合点は変わらない */
export function relationshipOf(a: Analysis, b: Analysis, purpose: RelationPurpose): Relationship {
  const base = compatibilityOf(a.chart, b.chart)
  const all: RelationItem[] = [
    ...base.items.map((item) => ({ key: item.key, score: item.score, weight: 0, base: item, evidence: [] })),
    crossPillars(a, b),
    yojinSupply(a, b),
    romance(a, b),
    roles(a, b, purpose),
  ]
  const weights = WEIGHTS[purpose]
  const items = all
    .filter((item) => weights[item.key])
    .map((item) => ({ ...item, weight: weights[item.key]! }))
    .sort((x, y) => y.weight - x.weight)
  const total = Math.round(items.reduce((sum, item) => sum + item.score * item.weight, 0) / 100)
  return { purpose, total, items, aSeesB: base.aSeesB, bSeesA: base.bSeesA }
}

// ---------------------------------------------------------------- 運気の同期

export type SyncKind = 'both' | 'aLeads' | 'bLeads' | 'caution' | null

export interface SyncYear {
  year: number
  a: number
  b: number
  kind: SyncKind
}

const yearScore = (analysis: Analysis, year: number) => {
  const graph = lifeGraph(analysis)
  const point = graph?.find((p) => p.year === year)
  return point ? point.score : fortuneFor(analysis, 'year', { year, month: 7, day: 1 }).scores.overall
}

/** ふたりの運気を年ごとに重ねる。片方が好調でもう片方が不調な年は「支える年」 */
export function syncYears(a: Analysis, b: Analysis, fromYear: number, count = 10): SyncYear[] {
  const result: SyncYear[] = []
  for (let year = fromYear; year < fromYear + count && year <= MAX_YEAR; year++) {
    const sa = yearScore(a, year)
    const sb = yearScore(b, year)
    let kind: SyncKind = null
    if (sa >= 64 && sb >= 64) kind = 'both'
    else if (sa >= 64 && sb < 54) kind = 'aLeads'
    else if (sb >= 64 && sa < 54) kind = 'bLeads'
    else if (sa < 52 && sb < 52) kind = 'caution'
    result.push({ year, a: sa, b: sb, kind })
  }
  return result
}

// ---------------------------------------------------------------- グループ

export interface GroupResult {
  /** matrix[i][j] = i と j の相性（対角は null） */
  matrix: (number | null)[][]
  /** メンバーごとの役割（最も強い資質のグループ） */
  roles: number[]
  best: [number, number]
  hardest: [number, number]
  average: number
}

export function groupOf(members: Analysis[], purpose: 'work' | 'friend'): GroupResult {
  const n = members.length
  const matrix: (number | null)[][] = Array.from({ length: n }, () => Array(n).fill(null))
  let best: [number, number] = [0, 1]
  let hardest: [number, number] = [0, 1]
  let sum = 0
  let pairs = 0
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const total = relationshipOf(members[i], members[j], purpose).total
      matrix[i][j] = total
      matrix[j][i] = total
      sum += total
      pairs++
      if (total > matrix[best[0]][best[1]]!) best = [i, j]
      if (total < matrix[hardest[0]][hardest[1]]!) hardest = [i, j]
    }
  }
  return {
    matrix,
    roles: members.map((m) => m.godBalance.dominant),
    best,
    hardest,
    average: pairs ? Math.round(sum / pairs) : 0,
  }
}

