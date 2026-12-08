import { describe, expect, it } from 'vitest'
import { YEAR_SECTIONS, composeYearReading, luckyActions, monthNote } from '../../content/yearReading'
import { analyze } from '../analysis'
import { buildChart } from '../chart'
import { pillarName } from '../constants'
import { setsuOfYear } from '../solarTerms'
import { YEAR_THEMES, yearReadingOf } from '../yearReading'
import type { BirthInput } from '../types'

function random(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

function randomInputs(seed: number, count: number): BirthInput[] {
  const next = random(seed)
  return Array.from({ length: count }, () => ({
    year: 1940 + Math.floor(next() * 80),
    month: 1 + Math.floor(next() * 12),
    day: 1 + Math.floor(next() * 28),
    hour: next() < 0.7 ? Math.floor(next() * 24) : undefined,
    minute: 0,
    gender: next() < 0.5 ? 'm' : next() < 0.8 ? 'f' : undefined,
  }))
}

const sample = analyze(buildChart({ year: 1990, month: 5, day: 15, hour: 8, minute: 30, longitude: 139.69, gender: 'f' }))

describe('年間鑑定', () => {
  it('2027 年は丁未', () => {
    expect(pillarName(yearReadingOf(sample, 2027).fortune.pillar)).toBe('丁未')
  })

  it('12 か月が 2027 年の立春から途切れずに続く', () => {
    const { months } = yearReadingOf(sample, 2027)
    expect(months).toHaveLength(12)
    expect(months[0].startMs).toBe(setsuOfYear(2027)[1].utcMs)
    expect(months[0].setsuName).toBe('立春')
    expect(months[11].setsuName).toBe('小寒')
    for (let i = 1; i < 12; i++) expect(months[i].startMs).toBe(months[i - 1].endMs)
    expect(months[11].endMs).toBe(setsuOfYear(2028)[1].utcMs)
    // 月の干支は 壬寅（2027 立春）から順に進む
    expect(pillarName(months[0].fortune.pillar)).toBe('壬寅')
    expect(months.map((m) => m.fortune.pillar.branch)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1])
  })

  it('点数は 0〜100、テーマの良い月・注意月は 12 か月の中から選ばれる', () => {
    for (const input of randomInputs(5, 120)) {
      const y = yearReadingOf(analyze(buildChart(input)), 2027)
      for (const m of y.months) {
        expect(m.fortune.scores.overall).toBeGreaterThanOrEqual(0)
        expect(m.fortune.scores.overall).toBeLessThanOrEqual(100)
      }
      for (const theme of YEAR_THEMES) {
        const t = y.themes[theme]
        expect(t.best).toHaveLength(2)
        expect(t.best).not.toContain(t.worst)
      }
      expect(y.quarters.map((q) => q.months.length)).toEqual([3, 3, 3, 3])
    }
  })

  it('同じ入力なら同じ結果', () => {
    const a = analyze(buildChart({ year: 1985, month: 8, day: 8, gender: 'm' }))
    const b = analyze(buildChart({ year: 1985, month: 8, day: 8, gender: 'm' }))
    expect(JSON.stringify(yearReadingOf(a, 2027))).toBe(JSON.stringify(yearReadingOf(b, 2027)))
  })

  it('どの命式でも全テーマに段落があり、差し込み漏れがない', () => {
    for (const input of randomInputs(9, 300)) {
      const a = analyze(buildChart(input))
      for (const year of [2027, 2028]) {
        const y = yearReadingOf(a, year)
        const reading = composeYearReading(a, y)
        for (const section of YEAR_SECTIONS) {
          expect(reading[section].length, `${section}`).toBeGreaterThan(0)
          for (const p of reading[section]) {
            expect(p.text).not.toMatch(/\{|undefined|NaN/)
            expect(p.evidence.length).toBeGreaterThan(0)
          }
        }
        for (const m of y.months) expect(monthNote(m.fortune)).not.toMatch(/undefined/)
        for (const line of luckyActions(a, y)) expect(line).not.toMatch(/undefined|\{/)
      }
    }
  })
})
