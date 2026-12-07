import type { Analysis } from './analysis'
import { TEN_GODS, TWELVE_STAGES } from './constants'
import { fortuneFor } from './fortune'
import type { DateParts, Fortune } from './fortune'

export type Purpose = 'challenge' | 'love' | 'money' | 'travel' | 'rest'

export interface LuckyDay {
  date: DateParts
  fortune: Fortune
  score: number
  reasons: string[]
}

interface Rule {
  base: (f: Fortune) => number
  /** 選ばない日 */
  exclude: (f: Fortune) => boolean
  bonuses: { when: (f: Fortune) => boolean; points: number; reason: (f: Fortune) => string }[]
}

const god = (f: Fortune) => `「${TEN_GODS[f.god]}」の日`
const stage = (f: Fortune) => `十二運「${TWELVE_STAGES[f.stage]}」で勢いがある`

const RULES: Record<Purpose, Rule> = {
  challenge: {
    base: (f) => f.scores.work,
    exclude: (f) => f.isVoid || f.dayRelation === 'clash',
    bonuses: [
      { when: (f) => [2, 4, 6, 7].includes(f.god), points: 8, reason: (f) => `${god(f)}で、行動が成果に結びつきやすい` },
      { when: (f) => [2, 3, 4].includes(f.stage), points: 6, reason: stage },
      { when: (f) => f.tags.includes('ekiba'), points: 5, reason: () => '駅馬の日で、新天地や変化に追い風' },
      { when: (f) => f.tags.includes('tenotsu'), points: 5, reason: () => '天乙貴人の日で、目上の助けを得やすい' },
      { when: (f) => f.tags.includes('useful'), points: 4, reason: () => '用神の五行が巡る' },
    ],
  },
  love: {
    base: (f) => f.scores.love,
    exclude: (f) => f.isVoid || f.dayRelation === 'clash',
    bonuses: [
      { when: (f) => f.stemCombine, points: 12, reason: () => '日干と干合する日で、人を惹きつける力が高まる' },
      { when: (f) => f.tags.includes('toka'), points: 8, reason: () => '桃花の日で、魅力が引き立つ' },
      { when: (f) => f.tags.includes('koen'), points: 6, reason: () => '紅艶の日で、華やかな印象を残せる' },
      { when: (f) => f.dayRelation === 'combine', points: 6, reason: () => '日支（配偶者宮）と支合する' },
      { when: (f) => [2, 4, 5].includes(f.god), points: 4, reason: (f) => `${god(f)}で、気持ちを素直に表しやすい` },
    ],
  },
  money: {
    base: (f) => f.scores.money,
    exclude: (f) => f.isVoid || f.dayRelation === 'clash' || f.god === 1,
    bonuses: [
      { when: (f) => [5, 7].includes(f.god), points: 8, reason: (f) => `${god(f)}で、堅実な判断ができる` },
      { when: (f) => f.god === 4, points: 4, reason: (f) => `${god(f)}で、お金の流れが活発になる` },
      { when: (f) => f.tags.includes('useful'), points: 5, reason: () => '用神の五行が巡る' },
      { when: (f) => f.tags.includes('tenotsu'), points: 4, reason: () => '天乙貴人の日で、信頼できる相手に恵まれる' },
    ],
  },
  travel: {
    base: (f) => f.scores.health,
    exclude: (f) => f.isVoid,
    bonuses: [
      { when: (f) => f.tags.includes('ekiba'), points: 10, reason: () => '駅馬の日で、移動や旅に縁がある' },
      { when: (f) => [2, 8].includes(f.god), points: 5, reason: (f) => `${god(f)}で、楽しみや発見に恵まれる` },
      { when: (f) => f.dayRelation === 'clash', points: 3, reason: () => '日支と冲で、日常から離れると気分が切り替わる' },
      { when: (f) => f.tags.includes('useful'), points: 4, reason: () => '用神の五行が巡る' },
    ],
  },
  rest: {
    base: (f) => 100 - f.scores.overall / 2,
    exclude: (f) => f.dayRelation === 'clash',
    bonuses: [
      { when: (f) => f.god >= 8, points: 10, reason: (f) => `${god(f)}で、学びと休息に向く` },
      { when: (f) => [8, 10, 11].includes(f.stage), points: 6, reason: (f) => `十二運「${TWELVE_STAGES[f.stage]}」で、力を蓄える時期` },
      { when: (f) => f.isVoid, points: 4, reason: () => '空亡の日で、新しいことより準備・整理に向く' },
    ],
  },
}

const addDays = (date: DateParts, days: number): DateParts => {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day + days))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

/** 目的に合う日を、from から days 日のあいだで上位 count 件探す。結果は日付順 */
export function luckyDays(analysis: Analysis, purpose: Purpose, from: DateParts, days = 60, count = 5): LuckyDay[] {
  const rule = RULES[purpose]
  const candidates: LuckyDay[] = []
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i)
    const fortune = fortuneFor(analysis, 'day', date)
    if (rule.exclude(fortune)) continue
    let score = rule.base(fortune)
    const reasons: string[] = []
    for (const bonus of rule.bonuses) {
      if (bonus.when(fortune)) {
        score += bonus.points
        reasons.push(bonus.reason(fortune))
      }
    }
    candidates.push({ date, fortune, score: Math.round(score), reasons })
  }
  const key = (d: DateParts) => d.year * 10000 + d.month * 100 + d.day
  return candidates
    .sort((a, b) => b.score - a.score || key(a.date) - key(b.date))
    .slice(0, count)
    .sort((a, b) => key(a.date) - key(b.date))
}
