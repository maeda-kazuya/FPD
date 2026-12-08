import { ekibaBranch, isStemClash, koenBranch, presentPillars, tenotsuBranches, tokaBranch } from './analysis'
import type { Analysis } from './analysis'
import { stemElement } from './constants'
import { fortuneFor } from './fortune'
import type { DateParts, Fortune } from './fortune'
import { branchRelations, isStemCombine } from './relations'
import type { BranchRelation } from './relations'
import { setsuOfYear } from './solarTerms'
import { DAY_MS } from './time'
import type { PillarKey } from './types'

/** その年の干支と、命式の柱ひとつとの関係 */
export interface YearPillarRelation {
  key: PillarKey
  stemCombine: boolean
  stemClash: boolean
  branch: BranchRelation[]
  /** 天剋地冲（天干も地支もぶつかる） */
  tenkoku: boolean
}

export type YearStar = 'tenotsu' | 'toka' | 'ekiba' | 'koen' | 'yojin' | 'kubo'

export interface YearMonth {
  /** 0 = 立春から始まる月 … 11 = 小寒から始まる月 */
  index: number
  setsuName: string
  startMs: number
  endMs: number
  /** 開始日（日本時間） */
  start: DateParts
  fortune: Fortune
}

export type YearTheme = 'work' | 'love' | 'money' | 'health' | 'relations'
export const YEAR_THEMES: YearTheme[] = ['work', 'love', 'money', 'health', 'relations']

export interface ThemeSummary {
  /** 年運の点数 */
  score: number
  /** 良い月（月の添字、上位 2 つ） */
  best: number[]
  /** 注意する月（月の添字） */
  worst: number
}

export interface Quarter {
  label: string
  months: number[]
  average: number
  /** その 3 か月に、1 年の平均よりいちばん上向くテーマ */
  bestTheme: YearTheme
}

export interface YearReading {
  year: number
  fortune: Fortune
  relations: YearPillarRelation[]
  stars: YearStar[]
  months: YearMonth[]
  themes: Record<YearTheme, ThemeSummary>
  quarters: Quarter[]
}

const JST = 9 * 3600_000
const jstDateOf = (ms: number): DateParts => {
  const d = new Date(ms + JST)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

/** テーマごとの点数。人間関係は恋愛・対人と仕事の平均で見る */
export const themeScore = (f: Fortune, theme: YearTheme) =>
  theme === 'relations' ? Math.round((f.scores.love + f.scores.work) / 2) : f.scores[theme]

const cache = new WeakMap<Analysis, Map<number, YearReading>>()

/** 干支年（立春〜翌年の立春）の詳しい年運。同じ命式・同じ年なら使い回す */
export function yearReadingOf(analysis: Analysis, year: number): YearReading {
  let byYear = cache.get(analysis)
  if (!byYear) cache.set(analysis, (byYear = new Map()))
  if (!byYear.has(year)) byYear.set(year, compute(analysis, year))
  return byYear.get(year)!
}

function compute(analysis: Analysis, year: number): YearReading {
  const { chart } = analysis
  const fortune = fortuneFor(analysis, 'year', { year, month: 7, day: 1 })
  const { stem, branch } = fortune.pillar

  const relations: YearPillarRelation[] = presentPillars(chart).map(([key, p]) => {
    const relations = branchRelations(branch, p.branch)
    const stemClash = isStemClash(stem, p.stem)
    return {
      key,
      stemCombine: isStemCombine(stem, p.stem),
      stemClash,
      branch: relations,
      tenkoku: stemClash && relations.includes('clash'),
    }
  })

  const stars: YearStar[] = []
  const bases = [chart.pillars.year.branch, chart.pillars.day.branch]
  if (tenotsuBranches(chart.dayStem).includes(branch)) stars.push('tenotsu')
  if (bases.some((b) => tokaBranch(b) === branch)) stars.push('toka')
  if (bases.some((b) => ekibaBranch(b) === branch)) stars.push('ekiba')
  if (koenBranch(chart.dayStem) === branch) stars.push('koen')
  // 羊刃: 陽干の帝旺の支
  const blade = [3, null, 6, null, 6, null, 9, null, 0, null][chart.dayStem]
  if (blade === branch) stars.push('yojin')
  if (chart.voidBranches.includes(branch)) stars.push('kubo')

  // 立春から始まる 12 の節月
  const terms = [...setsuOfYear(year).slice(1), setsuOfYear(year + 1)[0], setsuOfYear(year + 1)[1]]
  const months: YearMonth[] = terms.slice(0, 12).map((setsu, index) => {
    const start = jstDateOf(setsu.utcMs)
    // 節入りの日は前の月と混ざるので、2 日後の干支で月運を求める
    const probe = jstDateOf(setsu.utcMs + 2 * DAY_MS)
    return {
      index,
      setsuName: setsu.name,
      startMs: setsu.utcMs,
      endMs: terms[index + 1].utcMs,
      start,
      fortune: fortuneFor(analysis, 'month', probe),
    }
  })

  const themes = Object.fromEntries(
    YEAR_THEMES.map((theme) => {
      const order = months
        .map((m) => [themeScore(m.fortune, theme), m.index] as const)
        .sort((a, b) => b[0] - a[0] || a[1] - b[1])
      return [theme, { score: themeScore(fortune, theme), best: order.slice(0, 2).map(([, i]) => i), worst: order.at(-1)![1] }]
    }),
  ) as Record<YearTheme, ThemeSummary>

  const quarters: Quarter[] = ['春', '夏', '秋', '冬'].map((label, q) => {
    const indices = [q * 3, q * 3 + 1, q * 3 + 2]
    const inside = indices.map((i) => months[i].fortune)
    const average = Math.round(inside.reduce((s, f) => s + f.scores.overall, 0) / inside.length)
    // 1 年の平均と比べて、この 3 か月にいちばん上向くテーマ（テーマごとの点数の高さの差をならす）
    const lift = (theme: YearTheme) =>
      inside.reduce((s, f) => s + themeScore(f, theme), 0) / inside.length -
      months.reduce((s, m) => s + themeScore(m.fortune, theme), 0) / months.length
    const bestTheme = [...YEAR_THEMES].sort((x, y) => lift(y) - lift(x))[0]
    return { label, months: indices, average, bestTheme }
  })

  return { year, fortune, relations, stars, months, themes, quarters }
}

/** その年の干支の五行（天干） */
export const yearElement = (reading: YearReading) => stemElement(reading.fortune.pillar.stem)

/** 関係のある柱だけ */
export const activeRelations = (reading: YearReading) =>
  reading.relations.filter((r) => r.stemCombine || r.stemClash || r.branch.length > 0)
