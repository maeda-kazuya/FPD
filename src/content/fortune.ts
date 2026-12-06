import type { BranchRelation } from '../core/relations'
import type { Period } from '../core/fortune'

export const PERIOD_LABELS: Record<Period, string> = { day: '今日', month: '今月', year: '今年' }
export const PERIOD_NAMES: Record<Period, string> = { day: '日運', month: '月運', year: '年運' }

export const CATEGORY_LABELS = {
  work: '仕事・学業',
  love: '恋愛・対人',
  money: '金運',
  health: '健康',
} as const

/** 命式の日支との関係による一言 */
export const RELATION_NOTES: Record<BranchRelation, { label: string; text: string }> = {
  combine: {
    label: '支合',
    text: 'あなたの日支と結びつく「支合」の巡り。人との縁がまとまりやすく、協力や和解に追い風が吹きます。',
  },
  trine: {
    label: '三合',
    text: 'あなたの日支と力を合わせる「三合」の巡り。仲間や味方が増え、物事が広がりやすい流れです。',
  },
  clash: {
    label: '冲',
    text: 'あなたの日支とぶつかる「冲」の巡り。予定の変更や移動、気持ちの揺れが起きやすいので、余裕を持った行動を。',
  },
  punish: {
    label: '刑',
    text: 'あなたの日支と「刑」の関係。行き違いや思いこみからの摩擦に注意し、確認を丁寧にしましょう。',
  },
  harm: {
    label: '害',
    text: 'あなたの日支と「害」の関係。身近な人とのすれ違いが起きやすいので、早めのひと言を大切に。',
  },
}

export const STEM_COMBINE_NOTE = {
  label: '干合',
  text: 'あなたの日干と引き合う「干合」の巡り。人を惹きつける力が高まり、良い縁や協力関係が生まれやすくなります。',
}

export const VOID_NOTE = {
  label: '空亡',
  text: 'あなたにとって「空亡（天中殺）」にあたります。新しく大きなことを始めるより、準備・学び・整理に向くときです。',
}

/** 総合点に応じた見出し */
export function overallHeadline(score: number): string {
  if (score >= 82) return '絶好調。思いきって動いて吉'
  if (score >= 70) return '好調。追い風を感じられるとき'
  if (score >= 58) return 'まずまず。着実に進めましょう'
  if (score >= 46) return '慎重に。足元を固めるとき'
  return '充電のとき。無理せず整えて'
}
