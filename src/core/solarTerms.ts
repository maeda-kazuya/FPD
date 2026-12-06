import { SearchSunLongitude } from 'astronomy-engine'

/** 月の境目になる「節」。添字 0 が 1 月の小寒 */
export const SETSU_NAMES = [
  '小寒', '立春', '啓蟄', '清明', '立夏', '芒種', '小暑', '立秋', '白露', '寒露', '立冬', '大雪',
] as const

export interface Setsu {
  name: string
  /** 節入りの瞬間（UTC ミリ秒） */
  utcMs: number
  /** この節から始まる月の支（小寒 → 丑、立春 → 寅 …） */
  monthBranch: number
  /** この節から始まる月が属する干支年（立春で切り替わる） */
  solarYear: number
}

const cache = new Map<number, Setsu[]>()

/** 西暦 year 年に起こる 12 の節を時刻順に返す */
export function setsuOfYear(year: number): Setsu[] {
  const cached = cache.get(year)
  if (cached) return cached
  const list: Setsu[] = []
  for (let month = 1; month <= 12; month++) {
    const longitude = (285 + 30 * (month - 1)) % 360
    const found = SearchSunLongitude(longitude, new Date(Date.UTC(year, month - 1, 1)), 20)
    if (!found) throw new Error(`節入りを計算できません: ${year}-${month}`)
    list.push({
      name: SETSU_NAMES[month - 1],
      utcMs: found.date.getTime(),
      monthBranch: month % 12,
      solarYear: month >= 2 ? year : year - 1,
    })
  }
  cache.set(year, list)
  return list
}

function around(utcMs: number): Setsu[] {
  const year = new Date(utcMs).getUTCFullYear()
  return [...setsuOfYear(year - 1), ...setsuOfYear(year), ...setsuOfYear(year + 1)]
}

/** utcMs 以前で最後の節（その瞬間を含む） */
export function currentSetsu(utcMs: number): Setsu {
  const list = around(utcMs)
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].utcMs <= utcMs) return list[i]
  }
  throw new Error('節入りが見つかりません')
}

/** utcMs より後で最初の節 */
export function nextSetsu(utcMs: number): Setsu {
  const found = around(utcMs).find((s) => s.utcMs > utcMs)
  if (!found) throw new Error('節入りが見つかりません')
  return found
}

/** [fromMs, toMs) の間に起こる節 */
export function setsuBetween(fromMs: number, toMs: number): Setsu | null {
  return around(fromMs).find((s) => s.utcMs >= fromMs && s.utcMs < toMs) ?? null
}
