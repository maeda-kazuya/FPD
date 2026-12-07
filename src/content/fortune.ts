import type { BranchRelation } from '../core/relations'
import type { DaiunOverlap, FortuneTag, Period } from '../core/fortune'
import type { Purpose } from '../core/luckyDays'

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

/** カレンダーの印 */
export const TAG_LABELS: Record<FortuneTag, { mark: string; name: string; text: string }> = {
  useful: { mark: '用', name: '用神の日', text: 'あなたの命式を整える五行が巡る、追い風の日' },
  harmful: { mark: '忌', name: '忌神の日', text: '命式の偏りが強まりやすい日。大きな決断は控えめに' },
  combine: { mark: '合', name: '干合の日', text: '日干と引き合い、縁や協力が生まれやすい日' },
  clash: { mark: '冲', name: '冲の日', text: '日支とぶつかり、変化や予定変更が起きやすい日' },
  void: { mark: '空', name: '空亡の日', text: '新しく始めるより、準備や整理に向く日' },
  toka: { mark: '桃', name: '桃花の日', text: '魅力が引き立ち、人に好かれやすい日' },
  ekiba: { mark: '駅', name: '駅馬の日', text: '移動・旅・新しい環境に縁がある日' },
  tenotsu: { mark: '貴', name: '天乙貴人の日', text: '目上や周囲の助けを得やすい日' },
  koen: { mark: '艶', name: '紅艶の日', text: '華やかさが増し、印象を残しやすい日' },
}

/** 大運との重なり */
export const DAIUN_OVERLAP_NOTES: Record<Exclude<DaiunOverlap, null>, { label: string; text: string }> = {
  same: {
    label: '歳運併臨',
    text: 'いま巡っている大運と同じ干支が重なります。大運のテーマが極端に強く出るため、良くも悪くも振れ幅が大きくなりがち。勢いに任せず、節度を意識して。',
  },
  tenkoku: {
    label: '天剋地冲',
    text: '大運と天干・地支の両方でぶつかる組み合わせです。環境や立場が大きく動きやすいので、守るべきものを決めておくと、変化を味方にできます。',
  },
  combine: {
    label: '大運と干合',
    text: '大運と天干が引き合う巡りです。10 年単位の流れと噛み合い、長く続く縁や仕事のきっかけをつかみやすくなります。',
  },
}

/** 用神から見た巡りの一言 */
export function yojinNote(value: number, useful: string, harmful: string): string | null {
  if (value >= 0.5) return `命式を整える用神「${useful}」の気が巡ります。いつもより力が出やすく、積極策が実を結びやすいとき。`
  if (value <= -0.5) return `命式の偏りを強める忌神「${harmful}」の気が巡ります。勢いだけで決めず、一呼吸おいて判断を。`
  return null
}

export const PURPOSE_LABELS: Record<Purpose, { name: string; lead: string }> = {
  challenge: { name: '挑戦・転職', lead: '新しいことを始める・面接・プレゼン' },
  love: { name: '告白・デート', lead: '気持ちを伝える・出会い・デート' },
  money: { name: '契約・お金', lead: '契約・購入・投資の判断' },
  travel: { name: '旅行・移動', lead: '旅行・引っ越し・出張' },
  rest: { name: '休養・準備', lead: '休む・学ぶ・計画を立てる' },
}

export const PURPOSES = Object.keys(PURPOSE_LABELS) as Purpose[]
