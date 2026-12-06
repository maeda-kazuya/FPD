import { mod, pillarFromIndex } from './constants'
import { currentSetsu } from './solarTerms'
import type { Setsu } from './solarTerms'
import { julianDayNumber } from './time'
import type { Pillar } from './types'

/** 節から年柱を求める（年は立春で切り替わる。1984 年 = 甲子） */
const yearPillarOf = (setsu: Setsu): Pillar => pillarFromIndex(setsu.solarYear - 4)

/** 節から月柱を求める（月干は五虎遁: 甲・己の年は丙寅から） */
export function monthPillarOf(setsu: Setsu): Pillar {
  const yearStem = mod(setsu.solarYear - 4, 10)
  const tigerStem = ((yearStem % 5) * 2 + 2) % 10
  const monthsFromTiger = mod(setsu.monthBranch - 2, 12)
  return { stem: (tigerStem + monthsFromTiger) % 10, branch: setsu.monthBranch }
}

/** ある瞬間の年柱・月柱 */
export function yearMonthPillars(utcMs: number): { year: Pillar; month: Pillar } {
  const setsu = currentSetsu(utcMs)
  return { year: yearPillarOf(setsu), month: monthPillarOf(setsu) }
}

/** 暦日の日柱の通し番号（甲子 = 0） */
export const dayPillarIndex = (year: number, month: number, day: number) =>
  mod(julianDayNumber(year, month, day) + 49, 60)

/**
 * 壁時計から日柱・時柱を求める。
 * 23 時台は子の刻。lateZiNextDay が true なら日柱も翌日に進め、
 * false なら日柱は当日のまま、時干だけ翌日の日干から取る（夜子時）。
 */
export function dayHourPillars(
  wall: { year: number; month: number; day: number; hour: number },
  lateZiNextDay: boolean,
): { day: Pillar; hour: Pillar } {
  const civilIndex = dayPillarIndex(wall.year, wall.month, wall.day)
  const exactIndex = wall.hour >= 23 ? civilIndex + 1 : civilIndex
  const day = pillarFromIndex(lateZiNextDay ? exactIndex : civilIndex)
  const hourBranch = Math.floor((wall.hour + 1) / 2) % 12
  const exactDayStem = mod(exactIndex, 10)
  // 五鼠遁: 甲・己の日は甲子の刻から
  const hourStem = ((exactDayStem % 5) * 2 + hourBranch) % 10
  return { day, hour: { stem: hourStem, branch: hourBranch } }
}
