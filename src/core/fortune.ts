import { pillarYojinValue, ekibaBranch, koenBranch, tenotsuBranches, tokaBranch } from './analysis'
import type { Analysis } from './analysis'
import { TEN_GODS, TWELVE_STAGES, pillarFromIndex, pillarIndex, stemElement, tenGod, twelveStage } from './constants'
import { buildDaiun } from './daiun'
import type { Daiun } from './daiun'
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

/** 点数の内訳。delta は総合点への寄与 */
export interface FortuneFactor {
  label: string
  delta: number
}

export type FortuneTag = 'combine' | 'clash' | 'void' | 'useful' | 'harmful' | 'toka' | 'ekiba' | 'tenotsu' | 'koen'

export type DaiunOverlap = 'same' | 'tenkoku' | 'combine' | null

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
  /** 用神から見た巡りの良し悪し（−1〜+1） */
  yojinValue: number
  /** その時期に巡っている大運（性別が分かるときのみ） */
  daiunPillar: Pillar | null
  /** 大運と、その年・月の干支の重なり */
  daiunOverlap: DaiunOverlap
  scores: FortuneScores
  factors: FortuneFactor[]
  tags: FortuneTag[]
  /** その期間に取り入れたい五行（用神） */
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
export const STAGE_BONUS = [6, -2, 6, 8, 10, -2, -6, -8, -4, -10, 0, 3]

/** 日支との関係による加減 [仕事, 恋愛, 金運, 健康] */
const RELATION_BONUS: Record<BranchRelation, number[]> = {
  combine: [6, 14, 6, 6],
  trine: [8, 6, 6, 4],
  clash: [-8, -12, -6, -12],
  punish: [-6, -6, -4, -8],
  harm: [-4, -8, -4, -4],
}

const RELATION_NAMES: Record<BranchRelation, string> = {
  combine: '支合',
  trine: '三合',
  clash: '冲',
  punish: '刑',
  harm: '害',
}

const YOJIN_WEIGHT = 9
const VOID_PENALTY = -8

const clamp = (n: number) => Math.max(8, Math.min(100, Math.round(n)))
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length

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

const daiunCache = new WeakMap<Chart, Daiun | null>()

/** 命式の大運（性別が分からなければ null）。同じ命式では使い回す */
export function daiunOf(chart: Chart): Daiun | null {
  if (!daiunCache.has(chart)) daiunCache.set(chart, chart.input.gender ? buildDaiun(chart, chart.input.gender) : null)
  return daiunCache.get(chart)!
}

/** ある日に巡っている大運の干支（立運前は月柱） */
export function daiunPillarAt(chart: Chart, date: DateParts): Pillar | null {
  const daiun = daiunOf(chart)
  if (!daiun) return null
  const { year, month } = chart.input
  const ageMonths = (date.year - year) * 12 + (date.month - month)
  let pillar: Pillar = chart.pillars.month
  for (const period of daiun.periods) {
    if (period.startAgeMonths <= ageMonths) pillar = period.pillar
  }
  return { stem: pillar.stem, branch: pillar.branch }
}

function overlapOf(daiun: Pillar, pillar: Pillar): DaiunOverlap {
  if (pillarIndex(daiun) === pillarIndex(pillar)) return 'same'
  const stemClash = Math.abs(daiun.stem - pillar.stem) === 6 && Math.min(daiun.stem, pillar.stem) < 4
  if (stemClash && primaryBranchRelation(daiun.branch, pillar.branch) === 'clash') return 'tenkoku'
  if (isStemCombine(daiun.stem, pillar.stem)) return 'combine'
  return null
}

const OVERLAP_FACTORS: Record<Exclude<DaiunOverlap, null>, FortuneFactor> = {
  same: { label: '大運と同じ干支が巡る（歳運併臨）', delta: -4 },
  tenkoku: { label: '大運とぶつかる（天剋地冲）', delta: -7 },
  combine: { label: '大運と干合する', delta: 4 },
}

/** 命式に対して、対象日の日運・月運・年運を求める。同じ入力なら常に同じ結果になる */
export function fortuneFor(analysis: Analysis, period: Period, date: DateParts): Fortune {
  const { chart } = analysis
  const pillar = pillarsOn(date)[period]
  const dayStem = chart.dayStem
  const god = tenGod(dayStem, pillar.stem)
  const stage = twelveStage(dayStem, pillar.branch)
  const dayRelation = primaryBranchRelation(pillar.branch, chart.pillars.day.branch)
  const monthRelation = primaryBranchRelation(pillar.branch, chart.pillars.month.branch)
  const stemCombine = isStemCombine(pillar.stem, dayStem)
  const isVoid = chart.voidBranches.includes(pillar.branch)
  const yojinValue = pillarYojinValue(analysis, pillar.stem, pillar.branch)

  // 身弱なら自分を助ける比劫・印が、身強なら力を外へ流す食傷・財・官が追い風になる
  const supportive = god < 2 || god >= 8
  let strengthBonus = 0
  if (chart.strength === 'weak') strengthBonus = supportive ? 8 : -6
  if (chart.strength === 'strong') strengthBonus = supportive ? -6 : 6

  const daiunPillar = period === 'day' ? null : daiunPillarAt(chart, date)
  const daiunOverlap = daiunPillar ? overlapOf(daiunPillar, pillar) : null

  // 総合点の内訳。各項目の delta を足すと、総合点（丸める前）になる。
  // shared は 4 テーマすべてに同じだけ効く項目、それ以外はテーマごとに効き方が違う
  const factors: FortuneFactor[] = []
  let shared = 0
  const add = (label: string, delta: number, isShared: boolean) => {
    factors.push({ label, delta })
    if (isShared) shared += delta
  }
  add(`巡る星「${TEN_GODS[god]}」`, mean(GOD_BASE[god]) - 60, false)
  add(`十二運「${TWELVE_STAGES[stage]}」の勢い`, STAGE_BONUS[stage], true)
  if (strengthBonus !== 0) {
    add(chart.strength === 'weak' ? '身弱の命式との相性' : '身強の命式との相性', strengthBonus, true)
  }
  if (dayRelation) add(`日支と${RELATION_NAMES[dayRelation]}`, mean(RELATION_BONUS[dayRelation]), false)
  if (monthRelation) {
    add(`月支と${RELATION_NAMES[monthRelation]}（仕事運に影響）`, RELATION_BONUS[monthRelation][0] / 8, false)
  }
  if (stemCombine) add('日干と干合', 14 / 4, false)
  if (isVoid) add('空亡にあたる', VOID_PENALTY, true)
  if (Math.abs(yojinValue) >= 0.05) {
    add(yojinValue > 0 ? '用神の五行が巡る' : '忌神の五行が巡る', yojinValue * YOJIN_WEIGHT, true)
  }
  if (daiunOverlap) add(OVERLAP_FACTORS[daiunOverlap].label, OVERLAP_FACTORS[daiunOverlap].delta, true)

  const values = CATEGORIES.map((_, i) => {
    let value = GOD_BASE[god][i] + shared
    if (dayRelation) value += RELATION_BONUS[dayRelation][i]
    return value
  })
  if (monthRelation) values[0] += RELATION_BONUS[monthRelation][0] / 2
  if (stemCombine) {
    values[0] += 4
    values[1] += 10
  }

  const [work, love, money, health] = values.map(clamp)
  const overall = clamp(60 + factors.reduce((sum, f) => sum + f.delta, 0))

  const tags: FortuneTag[] = []
  if (stemCombine) tags.push('combine')
  if (dayRelation === 'clash') tags.push('clash')
  if (isVoid) tags.push('void')
  if (yojinValue >= 0.5) tags.push('useful')
  if (yojinValue <= -0.5) tags.push('harmful')
  const bases = [chart.pillars.year.branch, chart.pillars.day.branch]
  if (bases.some((b) => tokaBranch(b) === pillar.branch)) tags.push('toka')
  if (bases.some((b) => ekibaBranch(b) === pillar.branch)) tags.push('ekiba')
  if (tenotsuBranches(dayStem).includes(pillar.branch)) tags.push('tenotsu')
  if (koenBranch(dayStem) === pillar.branch) tags.push('koen')

  return {
    period,
    pillar,
    god,
    stage,
    dayRelation,
    monthRelation,
    stemCombine,
    isVoid,
    yojinValue,
    daiunPillar,
    daiunOverlap,
    scores: { overall, work, love, money, health },
    factors: factors.map((f) => ({ ...f, delta: Math.round(f.delta * 10) / 10 })),
    tags,
    luckyElement: analysis.yojin.useful,
  }
}

/** 点数を 1〜5 の星の数に直す */
export const starsOf = (score: number) => Math.max(1, Math.min(5, Math.round((score - 20) / 16) + 1))

/** 天干の五行（運勢の色付けに使う） */
export const pillarElement = (pillar: Pillar) => stemElement(pillar.stem)
