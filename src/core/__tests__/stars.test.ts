import { Solar } from 'lunar-typescript'
import { describe, expect, it } from 'vitest'
import { buildChart } from '../chart'
import { compatibilityOf } from '../compatibility'
import {
  BRANCHES,
  STEMS,
  TEN_GODS,
  TWELVE_STAGES,
  pillarFromIndex,
  pillarIndex,
  pillarName,
  tenGod,
  twelveStage,
  voidBranches,
} from '../constants'
import { buildDaiun } from '../daiun'
import { countElements, judgeStrength } from '../elements'
import { analyze } from '../analysis'
import { fortuneFor, periodRange, pillarsOn, starsOf } from '../fortune'
import { branchRelations, isStemCombine, primaryBranchRelation } from '../relations'
import { wallFromMs } from '../time'

const stem = (name: string) => STEMS.indexOf(name as (typeof STEMS)[number])
const branch = (name: string) => BRANCHES.indexOf(name as (typeof BRANCHES)[number])

describe('干支の基本', () => {
  it('六十干支の通し番号と柱が相互に変換できる', () => {
    for (let i = 0; i < 60; i++) expect(pillarIndex(pillarFromIndex(i))).toBe(i)
    expect(pillarName(pillarFromIndex(0))).toBe('甲子')
    expect(pillarName(pillarFromIndex(59))).toBe('癸亥')
  })

  it('通変星（甲から見た十干）', () => {
    expect(STEMS.map((_, s) => TEN_GODS[tenGod(stem('甲'), s)])).toEqual([
      '比肩', '劫財', '食神', '傷官', '偏財', '正財', '偏官', '正官', '偏印', '印綬',
    ])
    expect(TEN_GODS[tenGod(stem('癸'), stem('戊'))]).toBe('正官')
    expect(TEN_GODS[tenGod(stem('辛'), stem('乙'))]).toBe('偏財')
  })

  it('十二運の長生と帝旺', () => {
    const cases: [string, string, string][] = [
      ['甲', '亥', '卯'], ['乙', '午', '寅'], ['丙', '寅', '午'], ['丁', '酉', '巳'], ['戊', '寅', '午'],
      ['己', '酉', '巳'], ['庚', '巳', '酉'], ['辛', '子', '申'], ['壬', '申', '子'], ['癸', '卯', '亥'],
    ]
    for (const [s, birth, peak] of cases) {
      expect(TWELVE_STAGES[twelveStage(stem(s), branch(birth))], `${s}の長生`).toBe('長生')
      expect(TWELVE_STAGES[twelveStage(stem(s), branch(peak))], `${s}の帝旺`).toBe('帝旺')
    }
    expect(TWELVE_STAGES[twelveStage(stem('甲'), branch('申'))]).toBe('絶')
  })

  it('空亡', () => {
    const name = (index: number) => voidBranches(pillarFromIndex(index)).map((b) => BRANCHES[b]).join('')
    expect(name(0)).toBe('戌亥') // 甲子
    expect(name(10)).toBe('申酉') // 甲戌
    expect(name(54)).toBe('子丑') // 戊午
  })
})

describe('干支の関係', () => {
  it('干合', () => {
    expect(isStemCombine(stem('甲'), stem('己'))).toBe(true)
    expect(isStemCombine(stem('癸'), stem('戊'))).toBe(true)
    expect(isStemCombine(stem('甲'), stem('庚'))).toBe(false)
  })

  it('支合・三合・冲・刑・害', () => {
    const rel = (a: string, b: string) => branchRelations(branch(a), branch(b))
    expect(rel('子', '丑')).toEqual(['combine'])
    expect(rel('寅', '亥')).toEqual(['combine'])
    expect(rel('申', '辰')).toEqual(['trine'])
    expect(rel('子', '午')).toEqual(['clash'])
    expect(rel('子', '卯')).toEqual(['punish'])
    expect(rel('酉', '戌')).toEqual(['harm'])
    expect(rel('寅', '巳')).toEqual(['punish', 'harm'])
    expect(rel('巳', '申')).toEqual(['combine', 'punish'])
    expect(rel('午', '午')).toEqual(['punish'])
    expect(rel('子', '寅')).toEqual([])
    expect(primaryBranchRelation(branch('巳'), branch('申'))).toBe('combine')
  })
})

describe('五行と身強・身弱', () => {
  it('点数の合計は「柱の数 × 2 ＋ 月支の加重 1」', () => {
    const four = buildChart({ year: 1990, month: 5, day: 15, hour: 14, minute: 30 })
    expect(four.elements.reduce((a, b) => a + b, 0)).toBeCloseTo(9)
    const three = buildChart({ year: 1990, month: 5, day: 15 })
    expect(three.elements.reduce((a, b) => a + b, 0)).toBeCloseTo(7)
  })

  it('自分と同じ五行ばかりなら身強、剋される五行ばかりなら身弱', () => {
    const wood = { stem: stem('甲'), branch: branch('寅') }
    const metal = { stem: stem('庚'), branch: branch('申') }
    const strong = countElements({ year: wood, month: wood, day: wood, hour: wood })
    expect(judgeStrength(stem('甲'), strong).strength).toBe('strong')
    const weak = countElements({ year: metal, month: metal, day: { stem: stem('甲'), branch: branch('申') }, hour: metal })
    expect(judgeStrength(stem('甲'), weak).strength).toBe('weak')
  })
})

describe('大運', () => {
  it('lunar-typescript と順逆・干支の並び・立運が一致する', () => {
    let seed = 7
    const next = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    for (let i = 0; i < 300; i++) {
      const input = {
        year: 1930 + Math.floor(next() * 150),
        month: 1 + Math.floor(next() * 12),
        day: 1 + Math.floor(next() * 28),
        hour: Math.floor(next() * 23),
        minute: Math.floor(next() * 60),
      }
      if (input.year >= 1948 && input.year <= 1951) continue
      const gender = next() < 0.5 ? 'm' : 'f'
      const chart = buildChart(input)
      const mine = buildDaiun(chart, gender)

      const cst = wallFromMs(chart.time.utcMs + 8 * 3600_000)
      const eightChar = Solar.fromYmdHms(cst.year, cst.month, cst.day, cst.hour, cst.minute, 0).getLunar().getEightChar()
      const yun = eightChar.getYun(gender === 'm' ? 1 : 0)
      const label = JSON.stringify({ input, gender })

      expect(mine.forward, label).toBe(yun.isForward())
      expect(mine.periods.map((p) => pillarName(p.pillar)), label).toEqual(
        yun.getDaYun().slice(1, 10).map((d) => d.getGanZhi()),
      )
      const oracleMonths = yun.getStartYear() * 12 + yun.getStartMonth() + yun.getStartDay() / 30
      expect(Math.abs(mine.startAgeMonths - oracleMonths), label).toBeLessThanOrEqual(1.5)
    }
  })

  it('節入り直後に生まれた順行の人は、立運がほぼ 10 歳になる', () => {
    // 2024-02-04 17:27 の立春直後・甲辰年（陽年）生まれの男性
    const chart = buildChart({ year: 2024, month: 2, day: 4, hour: 18, minute: 0 })
    const daiun = buildDaiun(chart, 'm')
    expect(daiun.forward).toBe(true)
    expect(daiun.startAgeMonths).toBeGreaterThan(116)
    expect(pillarName(daiun.periods[0].pillar)).toBe('丁卯')
    expect(buildDaiun(chart, 'f').forward).toBe(false)
    expect(buildDaiun(chart, 'f').startAgeMonths).toBe(0)
  })
})

describe('運勢', () => {
  const chart = analyze(buildChart({ year: 1990, month: 5, day: 15, hour: 14, minute: 30, longitude: 139.69, gender: 'f' }))

  it('対象日の干支を出す', () => {
    const p = pillarsOn({ year: 2024, month: 2, day: 10 })
    expect([pillarName(p.year), pillarName(p.month)]).toEqual(['甲辰', '丙寅'])
    const jan = pillarsOn({ year: 2000, month: 1, day: 1 })
    expect([pillarName(jan.year), pillarName(jan.month), pillarName(jan.day)]).toEqual(['己卯', '丙子', '戊午'])
  })

  it('同じ入力なら同じ結果で、点数は範囲内に収まる', () => {
    for (let day = 1; day <= 28; day++) {
      for (const period of ['day', 'month', 'year'] as const) {
        const date = { year: 2026, month: 12, day }
        const a = fortuneFor(chart, period, date)
        expect(fortuneFor(chart, period, date)).toEqual(a)
        for (const value of Object.values(a.scores)) {
          expect(value).toBeGreaterThanOrEqual(0)
          expect(value).toBeLessThanOrEqual(100)
        }
        expect(starsOf(a.scores.overall)).toBeGreaterThanOrEqual(1)
        expect(starsOf(a.scores.overall)).toBeLessThanOrEqual(5)
      }
    }
  })

  it('60 日で日運が一巡し、日によって点数が変わる', () => {
    const scores = new Set<number>()
    for (let i = 0; i < 60; i++) {
      const d = new Date(Date.UTC(2026, 0, 1 + i))
      const date = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
      scores.add(fortuneFor(chart, 'day', date).scores.overall)
    }
    expect(scores.size).toBeGreaterThan(10)
  })

  it('節月と干支年の範囲', () => {
    const month = periodRange('month', { year: 2024, month: 2, day: 10 })
    expect(new Date(month.startMs).toISOString().slice(0, 10)).toBe('2024-02-04')
    expect(new Date(month.endMs).toISOString().slice(0, 10)).toBe('2024-03-05')
    const year = periodRange('year', { year: 2024, month: 1, day: 10 })
    expect(new Date(year.startMs).toISOString().slice(0, 10)).toBe('2023-02-04')
    expect(new Date(year.endMs).toISOString().slice(0, 10)).toBe('2024-02-04')
  })
})

describe('相性', () => {
  const a = buildChart({ year: 1990, month: 5, day: 15, hour: 14, minute: 30 })
  const b = buildChart({ year: 1992, month: 11, day: 3 })

  it('入れ替えても総合点は同じで、0〜100 に収まる', () => {
    const ab = compatibilityOf(a, b)
    const ba = compatibilityOf(b, a)
    expect(ab.total).toBe(ba.total)
    expect(ab.total).toBeGreaterThanOrEqual(0)
    expect(ab.total).toBeLessThanOrEqual(100)
    expect(ab.aSeesB).toBe(ba.bSeesA)
    expect(ab.items.reduce((sum, item) => sum + item.weight, 0)).toBe(100)
  })

  it('日干が干合し日支が支合する 2 人は高得点、冲する 2 人は低めになる', () => {
    // 甲子日 と 己丑日（干合＋支合） / 甲子日 と 庚午日（相剋＋冲）
    const kinoeNe = buildChart({ year: 1984, month: 1, day: 31 })
    const tsuchinotoUshi = buildChart({ year: 1984, month: 2, day: 25 })
    const kanoeUma = buildChart({ year: 1984, month: 2, day: 6 })
    expect(pillarName(kinoeNe.pillars.day)).toBe('甲子')
    expect(pillarName(tsuchinotoUshi.pillars.day)).toBe('己丑')
    expect(pillarName(kanoeUma.pillars.day)).toBe('庚午')
    const good = compatibilityOf(kinoeNe, tsuchinotoUshi)
    const hard = compatibilityOf(kinoeNe, kanoeUma)
    expect(good.items[0].kind).toBe('combine')
    expect(good.items[1].kind).toBe('combine')
    expect(hard.items[0].kind).toBe('control')
    expect(hard.items[1].kind).toBe('clash')
    expect(good.total).toBeGreaterThan(hard.total + 20)
  })
})
