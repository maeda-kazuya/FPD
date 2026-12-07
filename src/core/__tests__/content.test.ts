import { describe, expect, it } from 'vitest'
import { DAY_PILLARS } from '../../content/dayPillars'
import { GOD_GROUP_TEXTS } from '../../content/godBalance'
import { HEALTH_TEXTS } from '../../content/health'
import { PALACE_TEXTS } from '../../content/palaces'
import { PATTERN_TEXTS } from '../../content/patterns'
import { READING_RULES, keywordsOf } from '../../content/reading'
import { SHINSATSU_TEXTS } from '../../content/shinsatsu'
import { YOJIN_TEXTS } from '../../content/yojin'
import { analyze } from '../analysis'
import { buildChart } from '../chart'
import { mainHidden, pillarFromIndex, tenGod } from '../constants'
import { elementExtremes } from '../elements'
import { THEMES, composeReading } from '../reading'
import type { BirthInput } from '../types'

function inputs(seed: number, count: number): BirthInput[] {
  let state = seed
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
  return Array.from({ length: count }, () => ({
    year: 1940 + Math.floor(next() * 80),
    month: 1 + Math.floor(next() * 12),
    day: 1 + Math.floor(next() * 28),
    ...(next() < 0.7 ? { hour: Math.floor(next() * 24), minute: Math.floor(next() * 60) } : {}),
    gender: next() < 0.5 ? ('m' as const) : ('f' as const),
  }))
}

describe('文章データの網羅', () => {
  it('件数がそろっている', () => {
    expect(DAY_PILLARS).toHaveLength(60)
    expect(PATTERN_TEXTS).toHaveLength(10)
    expect(GOD_GROUP_TEXTS).toHaveLength(5)
    expect(YOJIN_TEXTS).toHaveLength(5)
    expect(HEALTH_TEXTS).toHaveLength(5)
    for (const list of Object.values(PALACE_TEXTS)) expect(list).toHaveLength(10)
    expect(Object.keys(SHINSATSU_TEXTS)).toHaveLength(9)
  })

  it('配偶者宮の文が、その日柱の星と一致している', () => {
    const stars = ['比肩', '劫財', '食神', '傷官', '偏財', '正財', '偏官', '正官', '偏印', '印綬']
    for (let i = 0; i < 60; i++) {
      const pillar = pillarFromIndex(i)
      const text = DAY_PILLARS[i].spouse
      const mentioned = stars.filter((s) => text.includes(`配偶者宮に${s}`))
      expect(mentioned, `${i}`).toEqual([stars[tenGod(pillar.stem, mainHidden(pillar.branch))]])
    }
  })
})

describe('鑑定文の組み立て', () => {
  const people = inputs(42, 1000).map((input) => analyze(buildChart(input)))

  it('すべてのテーマに 1 段落以上あり、差し込み漏れがない', () => {
    for (const a of people.slice(0, 300)) {
      const reading = composeReading(a, READING_RULES)
      for (const theme of THEMES) {
        expect(reading[theme].length, theme).toBeGreaterThan(0)
        for (const p of reading[theme]) {
          expect(p.text).not.toMatch(/undefined|NaN|\{|\}/)
          expect(p.evidence.length, p.id).toBeGreaterThan(0)
        }
      }
      expect(keywordsOf(a)).toHaveLength(3)
    }
  })

  it('独自性: 同じ一文を受け取る人の割合が、従来方式より大幅に小さい', () => {
    // ある人の各段落が、全体の何割の人と共通しているかの平均（小さいほど「その人だけ」の文章）
    const commonness = (texts: string[][]) => {
      const count = new Map<string, number>()
      for (const list of texts) for (const text of new Set(list)) count.set(text, (count.get(text) ?? 0) + 1)
      let total = 0
      let n = 0
      for (const list of texts) {
        for (const text of list) {
          total += count.get(text)! / texts.length
          n++
        }
      }
      return total / n
    }
    const current = people.map((a) => {
      const reading = composeReading(a, READING_RULES)
      return THEMES.flatMap((theme) => reading[theme].map((p) => p.text))
    })
    // 従来方式: 日干の性格・中心星・日柱の十二運・多い五行・少ない五行・身強弱の 6 段落
    const legacy = people.map((a) => {
      const { strongest, weakest } = elementExtremes(a.chart.elements)
      return [
        `dm${a.chart.dayStem}`,
        `god${a.chart.pillars.month.branchGod}`,
        `stage${a.chart.pillars.day.stage}`,
        `ex${strongest}`,
        `lack${weakest}`,
        `st${a.chart.strength}`,
      ]
    })
    const now = commonness(current)
    const before = commonness(legacy)
    const sets = new Set(current.map((list) => list.join('|')))
    console.log(
      `一文あたりの共通率: 新方式 ${(now * 100).toFixed(1)}% / 従来 ${(before * 100).toFixed(1)}%、` +
        `段落数: 新方式 平均 ${(current.flat().length / current.length).toFixed(1)} / 従来 6、` +
        `鑑定文全体が異なる人: ${sets.size} / 1000`,
    )
    expect(now).toBeLessThan(before / 2)
    expect(sets.size).toBeGreaterThan(950)
  })
})
