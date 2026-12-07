import { branchElement, mod, stemElement, tenGod } from './constants'
import { elementShares } from './elements'
import { branchRelations, isStemCombine } from './relations'
import type { BranchRelation } from './relations'
import type { Chart, PillarDetail, PillarKey } from './types'

/** 鑑定の根拠。「命式のどこから、どう読んだか」 */
export interface Evidence {
  label: string
  detail: string
}

export const PILLAR_KEYS: PillarKey[] = ['year', 'month', 'day', 'hour']
export const PILLAR_LABELS: Record<PillarKey, string> = { year: '年柱', month: '月柱', day: '日柱', hour: '時柱' }

/** 通変星の 5 グループ: 0 比劫 / 1 食傷 / 2 財 / 3 官 / 4 印 */
export const GOD_GROUPS = ['比劫', '食傷', '財星', '官星', '印星'] as const
export const godGroup = (god: number) => Math.floor(god / 2)

/** 日干から見て、各グループにあたる五行 */
export const groupElement = (dayStem: number, group: number) => mod(stemElement(dayStem) + group, 5)

/** 五行が日干から見てどのグループか */
export const elementGroup = (dayStem: number, element: number) => mod(element - stemElement(dayStem), 5)

export const presentPillars = (chart: Chart) =>
  PILLAR_KEYS.filter((key) => chart.pillars[key] !== null).map((key) => [key, chart.pillars[key]!] as const)

// ---------------------------------------------------------------- 資質の 5 軸

const HIDDEN_WEIGHTS: Record<number, number[]> = { 1: [1], 2: [0.3, 0.7], 3: [0.2, 0.3, 0.5] }

export interface GodBalance {
  /** グループごとの点数 */
  scores: number[]
  /** 割合（合計 1） */
  shares: number[]
  dominant: number
  weakest: number
  /** 2 番目に多いグループ */
  second: number
}

/** 日干以外のすべての干（天干と蔵干）を通変星にし、5 グループに集計する。月支は 1.5 倍 */
export function godBalanceOf(chart: Chart): GodBalance {
  const scores = [0, 0, 0, 0, 0]
  for (const [key, pillar] of presentPillars(chart)) {
    if (key !== 'day') scores[godGroup(tenGod(chart.dayStem, pillar.stem))] += 1
    const weights = HIDDEN_WEIGHTS[pillar.hidden.length]
    const factor = key === 'month' ? 1.5 : 1
    pillar.hidden.forEach((stem, i) => {
      scores[godGroup(tenGod(chart.dayStem, stem))] += weights[i] * factor
    })
  }
  const shares = elementShares(scores)
  const order = scores.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1])
  return { scores, shares, dominant: order[0][1], second: order[1][1], weakest: order[4][1] }
}

// ---------------------------------------------------------------- 格局

export interface Pattern {
  /** 格局の種類。添字は通変星と同じ（比肩 → 建禄格、劫財 → 月刃格、ほかは「◯◯格」） */
  kind: number
  /** 格を決めた干 */
  stem: number
  /** 天干に透っていたか */
  revealed: boolean
  evidence: Evidence[]
}

export const PATTERN_NAMES = [
  '建禄格', '月刃格', '食神格', '傷官格', '偏財格', '正財格', '偏官格', '正官格', '偏印格', '印綬格',
] as const

const HIDDEN_ROLE = ['余気', '中気', '本気']

/** 月支の蔵干のうち、天干に透っているもの（本気 → 中気 → 余気の順）で格を決める。なければ本気 */
export function patternOf(chart: Chart): Pattern {
  const month = chart.pillars.month
  const heavenly = presentPillars(chart)
    .filter(([key]) => key !== 'day')
    .map(([, p]) => p.stem)
  const hidden = month.hidden
  const roleOf = (i: number) => HIDDEN_ROLE[HIDDEN_ROLE.length - hidden.length + i]
  let chosen = hidden.length - 1
  let revealed = false
  for (let i = hidden.length - 1; i >= 0; i--) {
    if (heavenly.includes(hidden[i])) {
      chosen = i
      revealed = true
      break
    }
  }
  const stem = hidden[chosen]
  const kind = tenGod(chart.dayStem, stem)
  return {
    kind,
    stem,
    revealed,
    evidence: [
      {
        label: `月支の蔵干（${roleOf(chosen)}）`,
        detail: revealed
          ? `天干にも現れている干を優先し、日干から見た通変星で格を決めました（${PATTERN_NAMES[kind]}）`
          : `天干に現れている蔵干がないため、本気で格を決めました（${PATTERN_NAMES[kind]}）`,
      },
    ],
  }
}

// ---------------------------------------------------------------- 用神

export type ElementRole = '用神' | '喜神' | '閑神' | '仇神' | '忌神'

export interface Yojin {
  /** 五行ごとの評価点（高いほど助けになる） */
  scores: number[]
  /** 五行ごとの役割 */
  roles: ElementRole[]
  useful: number
  favorable: number
  harmful: number
  /** 調候で補いたい五行（なければ null） */
  climate: number | null
  evidence: Evidence[]
}

const ROLE_ORDER: ElementRole[] = ['用神', '喜神', '閑神', '仇神', '忌神']
/** 季節: 亥子丑 = 冬、巳午未 = 夏 */
const WINTER = [11, 0, 1]
const SUMMER = [5, 6, 7]

/** 扶抑（強弱のバランス）・調候（季節の寒暖）・偏り（少ない五行）の 3 つから、五行を順位づける */
export function yojinOf(chart: Chart): Yojin {
  const self = stemElement(chart.dayStem)
  const shares = elementShares(chart.elements)
  const scores = [0, 0, 0, 0, 0]
  const evidence: Evidence[] = []
  const groupNames = ['比劫（自分と同じ五行）', '食傷（自分が生む五行）', '財星（自分が剋す五行）', '官星（自分を剋す五行）', '印星（自分を生む五行）']

  const support: Record<string, number[]> = {
    weak: [2, -2, -3, -2, 3],
    strong: [-3, 2, 2, 2, -2],
    balanced: [0, 0.5, 0.5, 0, 0],
  }
  support[chart.strength].forEach((value, group) => {
    scores[mod(self + group, 5)] += value
  })
  if (chart.strength === 'weak') {
    evidence.push({ label: '扶抑', detail: `身弱なので、日主を助ける${groupNames[4]}と${groupNames[0]}を重んじます` })
  } else if (chart.strength === 'strong') {
    evidence.push({ label: '扶抑', detail: '身強なので、力を外へ流す食傷・財星・官星を重んじます' })
  } else {
    evidence.push({ label: '扶抑', detail: '強弱が中和しているため、扶抑よりも季節と偏りを重視します' })
  }

  let climate: number | null = null
  const monthBranch = chart.pillars.month.branch
  if (WINTER.includes(monthBranch)) {
    climate = 1
    scores[1] += 2.5
    scores[4] -= 1.5
    evidence.push({ label: '調候', detail: '冬（亥・子・丑の月）の生まれなので、命式を温める「火」を求めます' })
  } else if (SUMMER.includes(monthBranch)) {
    climate = 4
    scores[4] += 2.5
    scores[1] -= 1.5
    evidence.push({ label: '調候', detail: '夏（巳・午・未の月）の生まれなので、命式を潤す「水」を求めます' })
  }

  shares.forEach((share, element) => {
    scores[element] += (0.2 - share) * 8
  })
  const missing = shares.map((s, i) => [s, i] as const).filter(([s]) => s < 0.05)
  if (missing.length > 0) {
    evidence.push({
      label: '偏り',
      detail: `命式にほとんどない五行（${missing.map(([, i]) => '木火土金水'[i]).join('・')}）を補う向きに加点しました`,
    })
  }

  const order = scores.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1])
  const roles = [] as ElementRole[]
  order.forEach(([, element], rank) => {
    roles[element] = ROLE_ORDER[rank]
  })
  return { scores, roles, useful: order[0][1], favorable: order[1][1], harmful: order[4][1], climate, evidence }
}

/** 用神・忌神から見た、ある五行の巡りの良し悪し（−1〜+1） */
export const roleValue: Record<ElementRole, number> = { 用神: 1, 喜神: 0.5, 閑神: 0, 仇神: -0.5, 忌神: -1 }

// ---------------------------------------------------------------- 神殺

export type ShinsatsuKind =
  | 'tenotsu'
  | 'bunsho'
  | 'yojin'
  | 'ekiba'
  | 'toka'
  | 'kagai'
  | 'koen'
  | 'kaigo'
  | 'kubo'

export interface ShinsatsuHit {
  kind: ShinsatsuKind
  pillars: PillarKey[]
}

const TENOTSU = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5]]
const BUNSHO = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3]
const KOEN = [6, 8, 2, 7, 4, 4, 10, 9, 0, 8]
const YOJIN_BLADE: (number | null)[] = [3, null, 6, null, 6, null, 9, null, 0, null]
/** 三合のグループ（申子辰 = 0、巳酉丑 = 1、寅午戌 = 2、亥卯未 = 3）ごとの 駅馬・桃花・華蓋 */
const EKIBA = [2, 11, 8, 5]
const TOKA = [9, 6, 3, 0]
const KAGAI = [4, 1, 10, 7]
const KAIGO = ['6-4', '6-10', '8-4', '4-10']

export const ekibaBranch = (branch: number) => EKIBA[branch % 4]
export const tokaBranch = (branch: number) => TOKA[branch % 4]
export const koenBranch = (dayStem: number) => KOEN[dayStem]
export const tenotsuBranches = (dayStem: number) => TENOTSU[dayStem]
export const bunshoBranch = (dayStem: number) => BUNSHO[dayStem]

/** 命式の神殺。日干・日支・年支から見て、どの柱の地支に出ているかを返す */
export function shinsatsuOf(chart: Chart): ShinsatsuHit[] {
  const pillars = presentPillars(chart)
  const where = (test: (p: PillarDetail, key: PillarKey) => boolean) =>
    pillars.filter(([key, p]) => test(p, key)).map(([key]) => key)
  const fromBases = (table: number[]) =>
    where((p, key) =>
      (['year', 'day'] as const).some((base) => base !== key && table[chart.pillars[base].branch % 4] === p.branch),
    )
  const d = chart.dayStem
  const hits: ShinsatsuHit[] = [
    { kind: 'tenotsu', pillars: where((p) => TENOTSU[d].includes(p.branch)) },
    { kind: 'bunsho', pillars: where((p) => BUNSHO[d] === p.branch) },
    { kind: 'yojin', pillars: where((p) => YOJIN_BLADE[d] === p.branch) },
    { kind: 'ekiba', pillars: fromBases(EKIBA) },
    { kind: 'toka', pillars: fromBases(TOKA) },
    { kind: 'kagai', pillars: fromBases(KAGAI) },
    { kind: 'koen', pillars: where((p) => KOEN[d] === p.branch) },
    {
      kind: 'kaigo',
      pillars: KAIGO.includes(`${chart.pillars.day.stem}-${chart.pillars.day.branch}`) ? ['day'] : [],
    },
    { kind: 'kubo', pillars: where((p, key) => key !== 'day' && chart.voidBranches.includes(p.branch)) },
  ]
  return hits.filter((hit) => hit.pillars.length > 0)
}

// ---------------------------------------------------------------- 命式内の関係

export type InteractionKind = 'stemCombine' | 'stemClash' | 'tenkokuChichu' | BranchRelation

export interface Interaction {
  pair: [PillarKey, PillarKey]
  kind: InteractionKind
  /** 隣り合う柱か（隣どうしのほうが影響が強い） */
  adjacent: boolean
}

/** 天干の七冲（甲庚・乙辛・丙壬・丁癸） */
export const isStemClash = (a: number, b: number) => Math.abs(a - b) === 6 && Math.min(a, b) < 4

export function interactionsOf(chart: Chart): Interaction[] {
  const pillars = presentPillars(chart)
  const result: Interaction[] = []
  for (let i = 0; i < pillars.length; i++) {
    for (let j = i + 1; j < pillars.length; j++) {
      const [ka, a] = pillars[i]
      const [kb, b] = pillars[j]
      const pair: [PillarKey, PillarKey] = [ka, kb]
      const adjacent = Math.abs(PILLAR_KEYS.indexOf(ka) - PILLAR_KEYS.indexOf(kb)) === 1
      const relations = branchRelations(a.branch, b.branch)
      if (isStemClash(a.stem, b.stem) && relations.includes('clash')) {
        result.push({ pair, kind: 'tenkokuChichu', adjacent })
        continue
      }
      if (isStemCombine(a.stem, b.stem)) result.push({ pair, kind: 'stemCombine', adjacent })
      if (isStemClash(a.stem, b.stem)) result.push({ pair, kind: 'stemClash', adjacent })
      for (const kind of relations) {
        // 同じ支どうしの自刑は、命式内では意味が薄いので数えない
        if (kind === 'punish' && a.branch === b.branch) continue
        result.push({ pair, kind, adjacent })
      }
    }
  }
  return result
}

// ---------------------------------------------------------------- 宮位

export interface Palace {
  key: PillarKey
  /** 天干の通変星（日柱は null） */
  stemGod: number | null
  branchGod: number
  stage: number
  shinsatsu: ShinsatsuKind[]
}

export function palacesOf(chart: Chart, hits: ShinsatsuHit[]): Palace[] {
  return presentPillars(chart).map(([key, p]) => ({
    key,
    stemGod: p.stemGod,
    branchGod: p.branchGod,
    stage: p.stage,
    shinsatsu: hits.filter((h) => h.pillars.includes(key)).map((h) => h.kind),
  }))
}

// ---------------------------------------------------------------- まとめ

export interface Analysis {
  chart: Chart
  godBalance: GodBalance
  pattern: Pattern
  yojin: Yojin
  shinsatsu: ShinsatsuHit[]
  interactions: Interaction[]
  palaces: Palace[]
}

export function analyze(chart: Chart): Analysis {
  const shinsatsu = shinsatsuOf(chart)
  return {
    chart,
    godBalance: godBalanceOf(chart),
    pattern: patternOf(chart),
    yojin: yojinOf(chart),
    shinsatsu,
    interactions: interactionsOf(chart),
    palaces: palacesOf(chart, shinsatsu),
  }
}

export const hasShinsatsu = (analysis: Analysis, kind: ShinsatsuKind) => analysis.shinsatsu.some((h) => h.kind === kind)

/** ある干支が巡ってきたとき、用神から見てどうか（天干を主、地支を従として −1〜+1） */
export function pillarYojinValue(analysis: Analysis, stem: number, branch: number): number {
  const { roles } = analysis.yojin
  return (roleValue[roles[stemElement(stem)]] * 2 + roleValue[roles[branchElement(branch)]]) / 3
}

