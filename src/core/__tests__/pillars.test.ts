import { Solar } from 'lunar-typescript'
import { describe, expect, it } from 'vitest'
import { buildChart } from '../chart'
import { pillarName } from '../constants'
import { dayHourPillars, yearMonthPillars } from '../pillars'
import { currentSetsu, nextSetsu, setsuOfYear } from '../solarTerms'
import { equationOfTimeMinutes, jstWallToUtc, tokyoOffsetMs, wallFromMs } from '../time'

const names = (input: Parameters<typeof buildChart>[0]) => {
  const { year, month, day, hour } = buildChart(input).pillars
  return [year, month, day, hour].map((p) => (p ? pillarName(p) : null))
}

/** 決定的な擬似乱数（テストを再現可能にする） */
function random(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

describe('既知の命式', () => {
  it('2000-01-01 正午は 己卯年 丙子月 戊午日 戊午時', () => {
    expect(names({ year: 2000, month: 1, day: 1, hour: 12, minute: 0 })).toEqual(['己卯', '丙子', '戊午', '戊午'])
  })

  it('時刻不明なら時柱は出さない', () => {
    expect(names({ year: 2000, month: 1, day: 1 })).toEqual(['己卯', '丙子', '戊午', null])
  })

  it('1984-02-05 は甲子年の始まり（丙寅月）', () => {
    expect(names({ year: 1984, month: 2, day: 5 }).slice(0, 2)).toEqual(['甲子', '丙寅'])
  })
})

describe('節入り', () => {
  it('2024 年の立春は 2/4 17:27 JST ごろ', () => {
    const risshun = setsuOfYear(2024)[1]
    expect(risshun.name).toBe('立春')
    expect(new Date(risshun.utcMs).toISOString().slice(0, 16)).toBe('2024-02-04T08:26')
  })

  it('立春の前後 1 分で年柱・月柱が切り替わる', () => {
    expect(names({ year: 2024, month: 2, day: 4, hour: 17, minute: 26 }).slice(0, 2)).toEqual(['癸卯', '乙丑'])
    expect(names({ year: 2024, month: 2, day: 4, hour: 17, minute: 27 }).slice(0, 2)).toEqual(['甲辰', '丙寅'])
  })

  it('時刻不明で節入り当日なら、月柱が変わりうることを知らせる', () => {
    const chart = buildChart({ year: 2024, month: 2, day: 4 })
    expect(chart.ambiguousMonth?.termName).toBe('立春')
    expect(pillarName(chart.ambiguousMonth!.before)).toBe('乙丑')
    expect(pillarName(chart.ambiguousMonth!.after)).toBe('丙寅')
    expect(buildChart({ year: 2024, month: 2, day: 5 }).ambiguousMonth).toBeNull()
    expect(buildChart({ year: 2024, month: 2, day: 4, hour: 3 }).ambiguousMonth).toBeNull()
  })

  it('前後の節を引ける', () => {
    const t = jstWallToUtc(2024, 3, 1, 12)
    expect(currentSetsu(t).name).toBe('立春')
    expect(nextSetsu(t).name).toBe('啓蟄')
  })
})

describe('時刻の扱い', () => {
  it('夏時間（1948–1951）を吸収する', () => {
    expect(tokyoOffsetMs(Date.UTC(1950, 6, 1, 3))).toBe(10 * 3600_000)
    expect(tokyoOffsetMs(Date.UTC(1950, 0, 1, 3))).toBe(9 * 3600_000)
    expect(new Date(jstWallToUtc(1950, 7, 1, 12, 0)).toISOString()).toBe('1950-07-01T02:00:00.000Z')
    expect(new Date(jstWallToUtc(1990, 7, 1, 12, 0)).toISOString()).toBe('1990-07-01T03:00:00.000Z')
  })

  it('夏時間中の 13:30 は標準時の 12:30（午の刻）として扱う', () => {
    const chart = buildChart({ year: 1950, month: 7, day: 1, hour: 13, minute: 30 })
    expect(chart.time.dst).toBe(true)
    expect(chart.time.correctionMinutes).toBe(-60)
    expect(chart.pillars.hour?.branch).toBe(6)
  })

  it('均時差は 11 月初旬に約 +16 分、2 月中旬に約 −14 分', () => {
    expect(equationOfTimeMinutes(Date.UTC(2024, 10, 3, 3))).toBeCloseTo(16.4, 0)
    expect(equationOfTimeMinutes(Date.UTC(2024, 1, 11, 3))).toBeCloseTo(-14.2, 0)
  })

  it('同じ時刻でも出生地で時柱が変わる（札幌と那覇）', () => {
    const base = { year: 1990, month: 6, day: 15, hour: 13, minute: 10 }
    const sapporo = buildChart({ ...base, longitude: 141.35 })
    const naha = buildChart({ ...base, longitude: 127.68 })
    expect(sapporo.time.trueSolar).toBe(true)
    expect(sapporo.time.correctionMinutes).toBeGreaterThan(20)
    expect(naha.time.correctionMinutes).toBeLessThan(-25)
    expect(sapporo.pillars.hour?.branch).toBe(7) // 未の刻
    expect(naha.pillars.hour?.branch).toBe(6) // 午の刻
  })

  it('23 時台は子の刻。日の切替は設定で選べる', () => {
    const late = { year: 2000, month: 1, day: 1, hour: 23, minute: 30 }
    // 既定: 23 時で翌日（己未）に切り替える
    expect(names(late).slice(2)).toEqual(['己未', '甲子'])
    // 0 時切替: 日柱は当日（戊午）のまま、時干は翌日の日干から取る
    expect(names({ ...late, lateZiNextDay: false }).slice(2)).toEqual(['戊午', '甲子'])
    expect(names({ ...late, hour: 0 }).slice(2)).toEqual(['戊午', '壬子'])
  })
})

describe('lunar-typescript との突合せ', () => {
  it('1900–2100 のランダムな 3000 件で四柱が一致する', () => {
    const next = random(20261206)
    let compared = 0
    for (let i = 0; i < 3000; i++) {
      const year = 1900 + Math.floor(next() * 201)
      const month = 1 + Math.floor(next() * 12)
      const day = 1 + Math.floor(next() * 28)
      const hour = Math.floor(next() * 24)
      const minute = Math.floor(next() * 60)

      // 年柱・月柱は「瞬間」で決まる。オラクルは中国標準時（UTC+8）で節入りを見るので換算して渡す
      const utcMs = Date.UTC(year, month - 1, day, hour, minute)
      const nearTerm = Math.min(utcMs - currentSetsu(utcMs).utcMs, nextSetsu(utcMs).utcMs - utcMs)
      if (nearTerm > 5 * 60_000) {
        const cst = wallFromMs(utcMs + 8 * 3600_000)
        const oracle = Solar.fromYmdHms(cst.year, cst.month, cst.day, cst.hour, cst.minute, 0).getLunar().getEightChar()
        const mine = yearMonthPillars(utcMs)
        expect([pillarName(mine.year), pillarName(mine.month)], `${new Date(utcMs).toISOString()}`).toEqual([
          oracle.getYear(),
          oracle.getMonth(),
        ])
        compared++
      }

      // 日柱・時柱は壁時計で決まる
      for (const sect of [1, 2]) {
        const oracle = Solar.fromYmdHms(year, month, day, hour, minute, 0).getLunar().getEightChar()
        oracle.setSect(sect)
        const mine = dayHourPillars({ year, month, day, hour }, sect === 1)
        expect([pillarName(mine.day), pillarName(mine.hour)], `${year}-${month}-${day} ${hour}時 sect${sect}`).toEqual([
          oracle.getDay(),
          oracle.getTime(),
        ])
      }
    }
    expect(compared).toBeGreaterThan(2900)
  })
})
