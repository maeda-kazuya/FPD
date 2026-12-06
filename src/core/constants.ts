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

/** 蔵干（余気 → 中気 → 本気の順。最後が本気） */
export const HIDDEN_STEMS: readonly number[][] = [
  [9], // 子: 癸
  [9, 7, 5], // 丑: 癸 辛 己
  [4, 2, 0], // 寅: 戊 丙 甲
  [1], // 卯: 乙
  [1, 9, 4], // 辰: 乙 癸 戊
  [4, 6, 2], // 巳: 戊 庚 丙
  [5, 3], // 午: 己 丁
  [3, 1, 5], // 未: 丁 乙 己
  [4, 8, 6], // 申: 戊 壬 庚
  [7], // 酉: 辛
  [7, 3, 4], // 戌: 辛 丁 戊
  [0, 8], // 亥: 甲 壬
]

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
