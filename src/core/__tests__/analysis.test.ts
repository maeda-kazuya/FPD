import { describe, expect, it } from 'vitest'
import {
  PATTERN_NAMES,
  analyze,
  bunshoBranch,
  ekibaBranch,
  godBalanceOf,
  interactionsOf,
  koenBranch,
  patternOf,
  shinsatsuOf,
  tenotsuBranches,
  tokaBranch,
  yojinOf,
} from '../analysis'
import { buildChart } from '../chart'
import { BRANCHES, STEMS, pillarName } from '../constants'
import { fortuneFor } from '../fortune'
import { lifeGraph } from '../lifeGraph'
import { luckyDays } from '../luckyDays'
import type { Purpose } from '../luckyDays'
import { groupOf, relationshipOf, syncYears } from '../relationship'
import type { RelationPurpose } from '../relationship'
import type { BirthInput } from '../types'

const b = (name: string) => BRANCHES.indexOf(name as (typeof BRANCHES)[number])
const s = (name: string) => STEMS.indexOf(name as (typeof STEMS)[number])

function random(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

function randomInputs(seed: number, count: number, withTime = true): BirthInput[] {
  const next = random(seed)
  return Array.from({ length: count }, () => ({
    year: 1930 + Math.floor(next() * 90),
    month: 1 + Math.floor(next() * 12),
    day: 1 + Math.floor(next() * 28),
    ...(withTime && next() < 0.7 ? { hour: Math.floor(next() * 24), minute: Math.floor(next() * 60) } : {}),
    gender: next() < 0.5 ? ('m' as const) : ('f' as const),
  }))
}

// 1990-05-15 14:30 東京 → 庚午 辛巳 庚辰 癸未
const sample = buildChart({ year: 1990, month: 5, day: 15, hour: 14, minute: 30, longitude: 139.69, gender: 'f' })

describe('神殺の表', () => {
  it('天乙貴人・文昌・紅艶', () => {
    expect(tenotsuBranches(s('甲')).map((x) => BRANCHES[x])).toEqual(['丑', '未'])
    expect(tenotsuBranches(s('辛')).map((x) => BRANCHES[x])).toEqual(['寅', '午'])
    expect(tenotsuBranches(s('癸')).map((x) => BRANCHES[x])).toEqual(['卯', '巳'])
    expect(BRANCHES[bunshoBranch(s('甲'))]).toBe('巳')
    expect(BRANCHES[bunshoBranch(s('辛'))]).toBe('子')
    expect(BRANCHES[koenBranch(s('甲'))]).toBe('午')
  })

  it('駅馬・桃花は三合のグループで決まる', () => {
    expect(BRANCHES[ekibaBranch(b('子'))]).toBe('寅')
    expect(BRANCHES[ekibaBranch(b('午'))]).toBe('申')
    expect(BRANCHES[ekibaBranch(b('酉'))]).toBe('亥')
    expect(BRANCHES[ekibaBranch(b('卯'))]).toBe('巳')
    expect(BRANCHES[tokaBranch(b('申'))]).toBe('酉')
    expect(BRANCHES[tokaBranch(b('寅'))]).toBe('卯')
    expect(BRANCHES[tokaBranch(b('丑'))]).toBe('午')
    expect(BRANCHES[tokaBranch(b('未'))]).toBe('子')
  })

  it('庚午 辛巳 庚辰 癸未: 時柱に天乙貴人、日柱が魁罡', () => {
    expect([sample.pillars.year, sample.pillars.month, sample.pillars.day, sample.pillars.hour!].map(pillarName)).toEqual([
      '庚午', '辛巳', '庚辰', '癸未',
    ])
    expect(shinsatsuOf(sample)).toEqual([
      { kind: 'tenotsu', pillars: ['hour'] },
      { kind: 'kaigo', pillars: ['day'] },
    ])
  })
})

describe('格局', () => {
  it('月支の、節入りからの日数で選んだ蔵干（中心星）で格を決める', () => {
    const pattern = patternOf(sample)
    expect(PATTERN_NAMES[pattern.kind]).toBe('建禄格')
    expect(STEMS[pattern.stem]).toBe('庚')
    expect(pattern.revealed).toBe(true)
  })

  it('格局は常に中心星と一致する', () => {
    for (const input of randomInputs(3, 300)) {
      const chart = buildChart(input)
      const pattern = patternOf(chart)
      expect(pattern.stem).toBe(chart.pillars.month.active)
      expect(pattern.kind).toBe(chart.pillars.month.branchGod)
    }
  })
})

describe('命式内の関係', () => {
  it('年支 午 と時支 未 の支合を見つける', () => {
    expect(interactionsOf(sample)).toEqual([{ pair: ['year', 'hour'], kind: 'combine', adjacent: false }])
  })

  it('冲は天剋地冲としてまとめる', () => {
    // 甲子 と 庚午 を含む命式を探す
    let found = false
    for (const input of randomInputs(11, 3000)) {
      const chart = buildChart(input)
      for (const i of interactionsOf(chart)) {
        if (i.kind === 'tenkokuChichu') {
          const [x, y] = i.pair.map((k) => chart.pillars[k]!)
          expect(Math.abs(x.stem - y.stem)).toBe(6)
          expect(Math.abs(x.branch - y.branch)).toBe(6)
          found = true
        }
      }
    }
    expect(found).toBe(true)
  })
})

describe('資質の 5 軸と用神', () => {
  it('割合の合計は 1、最多と最少が正しい', () => {
    for (const input of randomInputs(5, 200)) {
      const balance = godBalanceOf(buildChart(input))
      expect(balance.shares.reduce((x, y) => x + y, 0)).toBeCloseTo(1)
      expect(Math.max(...balance.scores)).toBe(balance.scores[balance.dominant])
      expect(Math.min(...balance.scores)).toBe(balance.scores[balance.weakest])
    }
  })

  it('五行に 5 つの役割が 1 つずつ割り当てられる', () => {
    for (const input of randomInputs(6, 200)) {
      const yojin = yojinOf(buildChart(input))
      expect([...yojin.roles].sort()).toEqual(['仇神', '喜神', '用神', '閑神', '忌神'].sort())
      expect(yojin.roles[yojin.useful]).toBe('用神')
      expect(yojin.roles[yojin.harmful]).toBe('忌神')
    }
  })

  it('冬生まれで身弱な丙・丁の日主は、木か火を用神にする', () => {
    let checked = 0
    for (const input of randomInputs(8, 4000)) {
      const chart = buildChart(input)
      const winter = [11, 0, 1].includes(chart.pillars.month.branch)
      if (winter && chart.dayStem >= 2 && chart.dayStem <= 3 && chart.strength === 'weak') {
        const yojin = yojinOf(chart)
        expect([0, 1]).toContain(yojin.useful)
        expect([2, 3, 4]).toContain(yojin.harmful)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(5)
  })

  it('夏生まれで身強な丙・丁の日主は、火を忌神側に置く', () => {
    for (const input of randomInputs(9, 2000)) {
      const chart = buildChart(input)
      if ([5, 6, 7].includes(chart.pillars.month.branch) && chart.strength === 'strong' && chart.dayStem >= 2 && chart.dayStem <= 3) {
        expect(['仇神', '忌神', '閑神']).toContain(yojinOf(chart).roles[1])
      }
    }
  })
})

describe('運勢の内訳', () => {
  const analysis = analyze(sample)
  it('内訳を足すと総合点になる', () => {
    for (let day = 1; day <= 28; day++) {
      for (const period of ['day', 'month', 'year'] as const) {
        const f = fortuneFor(analysis, period, { year: 2027, month: 3, day })
        const raw = 60 + f.factors.reduce((sum, x) => sum + x.delta, 0)
        expect(Math.abs(Math.max(8, Math.min(100, raw)) - f.scores.overall)).toBeLessThanOrEqual(1)
      }
    }
  })

  it('年運・月運には大運が重なる', () => {
    const f = fortuneFor(analysis, 'year', { year: 2027, month: 7, day: 1 })
    expect(f.daiunPillar).not.toBeNull()
    expect(fortuneFor(analysis, 'day', { year: 2027, month: 7, day: 1 }).daiunPillar).toBeNull()
  })
})

describe('人生グラフ', () => {
  it('性別がなければ出さない', () => {
    expect(lifeGraph(analyze(buildChart({ year: 1990, month: 5, day: 15 })))).toBeNull()
  })

  it('0〜90 歳の 91 点で、大運の切り替わりを転機として示す', () => {
    const graph = lifeGraph(analyze(sample))!
    expect(graph).toHaveLength(91)
    expect(graph[0].age).toBe(0)
    for (const p of graph) {
      expect(p.score).toBeGreaterThanOrEqual(0)
      expect(p.score).toBeLessThanOrEqual(100)
    }
    const changes = graph.filter((p) => p.turning.includes('daiunChange')).map((p) => p.year)
    expect(changes.slice(0, 3)).toEqual([1993, 2003, 2013])
  })

  it('2100 年を超えない', () => {
    const graph = lifeGraph(analyze(buildChart({ year: 2050, month: 1, day: 1, gender: 'm' })))!
    expect(graph.at(-1)!.year).toBe(2100)
  })
})

describe('吉日検索', () => {
  const analysis = analyze(sample)
  const purposes: Purpose[] = ['challenge', 'love', 'money', 'travel', 'rest']
  it('目的ごとに最大 5 件、日付順で、同じ入力なら同じ結果', () => {
    for (const purpose of purposes) {
      const days = luckyDays(analysis, purpose, { year: 2027, month: 1, day: 1 })
      expect(days.length).toBeGreaterThan(0)
      expect(days.length).toBeLessThanOrEqual(5)
      const keys = days.map((d) => d.date.year * 10000 + d.date.month * 100 + d.date.day)
      expect([...keys].sort((x, y) => x - y)).toEqual(keys)
      expect(luckyDays(analysis, purpose, { year: 2027, month: 1, day: 1 })).toEqual(days)
    }
  })

  it('告白・デートの日に、空亡と日支の冲は選ばない', () => {
    for (const d of luckyDays(analysis, 'love', { year: 2027, month: 1, day: 1 }, 120, 20)) {
      expect(d.fortune.isVoid).toBe(false)
      expect(d.fortune.dayRelation).not.toBe('clash')
    }
  })
})

describe('目的別の相性・同期・グループ', () => {
  const people = randomInputs(12, 12).map((input) => analyze(buildChart(input)))
  const purposes: RelationPurpose[] = ['love', 'marriage', 'work', 'friend']

  it('重みの合計は 100、入れ替えても総合点は同じ', () => {
    for (const purpose of purposes) {
      for (let i = 0; i + 1 < people.length; i += 2) {
        const ab = relationshipOf(people[i], people[i + 1], purpose)
        const ba = relationshipOf(people[i + 1], people[i], purpose)
        expect(ab.items.reduce((sum, item) => sum + item.weight, 0)).toBe(100)
        expect(ab.total).toBe(ba.total)
        expect(ab.total).toBeGreaterThanOrEqual(0)
        expect(ab.total).toBeLessThanOrEqual(100)
      }
    }
  })

  it('目的によって点数が変わる', () => {
    const totals = new Set(purposes.map((p) => relationshipOf(people[0], people[1], p).total))
    expect(totals.size).toBeGreaterThan(1)
  })

  it('運気の同期は 10 年分', () => {
    const years = syncYears(people[0], people[1], 2027)
    expect(years.map((y) => y.year)).toEqual([2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036])
  })

  it('グループの相性表は対称で、最良ペア ≥ 最難ペア', () => {
    const group = groupOf(people.slice(0, 5), 'work')
    for (let i = 0; i < 5; i++) {
      expect(group.matrix[i][i]).toBeNull()
      for (let j = 0; j < 5; j++) if (i !== j) expect(group.matrix[i][j]).toBe(group.matrix[j][i])
    }
    expect(group.matrix[group.best[0]][group.best[1]]!).toBeGreaterThanOrEqual(group.matrix[group.hardest[0]][group.hardest[1]]!)
    expect(group.roles).toHaveLength(5)
  })
})
