import type { Pillar } from './types'

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
export const STEM_READINGS = [
  'きのえ', 'きのと', 'ひのえ', 'ひのと', 'つちのえ',
  'つちのと', 'かのえ', 'かのと', 'みずのえ', 'みずのと',
] as const

export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const
export const BRANCH_READINGS = [
  'ね', 'うし', 'とら', 'う', 'たつ', 'み', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'い',
] as const

/** 五行: 0 木 / 1 火 / 2 土 / 3 金 / 4 水（相生の順） */
export const ELEMENTS = ['木', '火', '土', '金', '水'] as const

export const TEN_GODS = [
  '比肩', '劫財', '食神', '傷官', '偏財', '正財', '偏官', '正官', '偏印', '印綬',
] as const

export const TWELVE_STAGES = [
  '長生', '沐浴', '冠帯', '建禄', '帝旺', '衰', '病', '死', '墓', '絶', '胎', '養',
] as const

const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4]

/**
 * 月律分野蔵干。節入りからの日数で、余気 → 中気 → 本気の順に司る干が移る（最後が本気）。
 * 日本で広く使われる配当による。流派によって日数や干が少し異なる。
 */
export const ZOKAN: readonly { stems: number[]; days: number[] }[] = [
  { stems: [8, 9], days: [10, 20] }, // 子: 壬 10 日 → 癸
  { stems: [9, 7, 5], days: [9, 3, 18] }, // 丑: 癸 9 日 → 辛 3 日 → 己
  { stems: [4, 2, 0], days: [7, 7, 16] }, // 寅: 戊 7 日 → 丙 7 日 → 甲
  { stems: [0, 1], days: [10, 20] }, // 卯: 甲 10 日 → 乙
  { stems: [1, 9, 4], days: [9, 3, 18] }, // 辰: 乙 9 日 → 癸 3 日 → 戊
  { stems: [4, 6, 2], days: [5, 9, 16] }, // 巳: 戊 5 日 → 庚 9 日 → 丙
  { stems: [2, 5, 3], days: [10, 9, 11] }, // 午: 丙 10 日 → 己 9 日 → 丁
  { stems: [3, 1, 5], days: [9, 3, 18] }, // 未: 丁 9 日 → 乙 3 日 → 己
  { stems: [4, 8, 6], days: [7, 7, 16] }, // 申: 戊 7 日 → 壬 7 日 → 庚
  { stems: [6, 7], days: [10, 20] }, // 酉: 庚 10 日 → 辛
  { stems: [7, 3, 4], days: [9, 3, 18] }, // 戌: 辛 9 日 → 丁 3 日 → 戊
  { stems: [4, 0, 8], days: [7, 5, 18] }, // 亥: 戊 7 日 → 甲 5 日 → 壬
]

/** 蔵干（余気 → 中気 → 本気の順。最後が本気） */
export const HIDDEN_STEMS: readonly number[][] = ZOKAN.map((z) => z.stems)

/** 蔵干ごとの重み（司る日数の割合）。五行や資質の集計に使う */
export const hiddenWeights = (branch: number) => {
  const { days } = ZOKAN[branch]
  const total = days.reduce((a, b) => a + b, 0)
  return days.map((d) => d / total)
}

/** 節入りから elapsedDays 日たった時点で、その支を司る蔵干の位置（HIDDEN_STEMS の添字） */
export function activeHiddenIndex(branch: number, elapsedDays: number): number {
  const { days } = ZOKAN[branch]
  let sum = 0
  for (let i = 0; i < days.length - 1; i++) {
    sum += days[i]
    if (elapsedDays < sum) return i
  }
  return days.length - 1
}

/** 蔵干の役割名（余気・中気・本気） */
export const hiddenRole = (branch: number, index: number) => {
  const count = HIDDEN_STEMS[branch].length
  return ['余気', '中気', '本気'][3 - count + index]
}

/** 十二運の「長生」にあたる支（日干ごと） */
const STAGE_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]

export const mod = (n: number, m: number) => ((n % m) + m) % m

export const stemElement = (stem: number) => Math.floor(stem / 2)
export const branchElement = (branch: number) => BRANCH_ELEMENT[branch]
/** 陽干・陽支なら true */
export const isYang = (index: number) => index % 2 === 0

/** 六十干支の通し番号（甲子 = 0）から柱へ */
export const pillarFromIndex = (index: number): Pillar => {
  const n = mod(index, 60)
  return { stem: n % 10, branch: n % 12 }
}

/** 柱から六十干支の通し番号へ */
export const pillarIndex = (p: Pillar) => mod(6 * p.stem - 5 * p.branch, 60)

export const pillarName = (p: Pillar) => STEMS[p.stem] + BRANCHES[p.branch]

/** 日干 dayStem から見た stem の通変星（TEN_GODS の添字） */
export const tenGod = (dayStem: number, stem: number) => {
  const relation = mod(stemElement(stem) - stemElement(dayStem), 5)
  const samePolarity = isYang(stem) === isYang(dayStem)
  return relation * 2 + (samePolarity ? 0 : 1)
}

/** 日干 dayStem が branch に巡ったときの十二運（TWELVE_STAGES の添字） */
export const twelveStage = (dayStem: number, branch: number) =>
  isYang(dayStem)
    ? mod(branch - STAGE_START[dayStem], 12)
    : mod(STAGE_START[dayStem] - branch, 12)

/** 蔵干の本気 */
export const mainHidden = (branch: number) => {
  const hidden = HIDDEN_STEMS[branch]
  return hidden[hidden.length - 1]
}

/** 日柱から空亡（天中殺）の 2 支を求める */
export const voidBranches = (day: Pillar): [number, number] => {
  const index = pillarIndex(day)
  const start = index - (index % 10)
  return [mod(start + 10, 12), mod(start + 11, 12)]
}
