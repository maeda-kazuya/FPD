export type Gender = 'm' | 'f'

/** 鑑定の入力。時刻はすべて日本の壁時計（当時の法定時刻）で与える。 */
export interface BirthInput {
  year: number
  month: number
  day: number
  /** 出生時刻（不明なら省略） */
  hour?: number
  minute?: number
  /** 出生地の東経。与えると経度差で地方時に補正する */
  longitude?: number
  /** 大運の順逆にのみ使う */
  gender?: Gender
  /** 23 時で日柱を翌日に切り替える（既定 false = 0 時切替） */
  lateZiNextDay?: boolean
}

/** 干支ひと組。stem は 0–9（甲…癸）、branch は 0–11（子…亥） */
export interface Pillar {
  stem: number
  branch: number
}

export interface WallTime {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

export type PillarKey = 'year' | 'month' | 'day' | 'hour'

export interface PillarDetail extends Pillar {
  /** 天干の通変星（日柱は日主なので null） */
  stemGod: number | null
  /** 蔵干（最後が本気） */
  hidden: number[]
  /** 節入りからの日数で選んだ、表に出す蔵干の位置（hidden の添字） */
  activeIndex: number
  /** 表に出す蔵干 */
  active: number
  /** 表に出す蔵干の通変星（月柱なら中心星） */
  branchGod: number
  /** 日干から見た十二運 */
  stage: number
}

export type Strength = 'strong' | 'balanced' | 'weak'

export interface Chart {
  input: BirthInput
  pillars: {
    year: PillarDetail
    month: PillarDetail
    day: PillarDetail
    hour: PillarDetail | null
  }
  /** 日干 */
  dayStem: number
  /** 空亡（天中殺）の 2 支 */
  voidBranches: [number, number]
  /** 五行の点数（木火土金水） */
  elements: number[]
  /** 日主を助ける五行の割合 0–1 */
  supportRatio: number
  strength: Strength
  time: {
    /** 出生の瞬間（UTC ミリ秒）。時刻不明なら当日正午 */
    utcMs: number
    hasTime: boolean
    /** 夏時間の期間だったか */
    dst: boolean
    /** 日柱・時柱の判定に使った壁時計（地方時または標準時） */
    wall: WallTime | null
    /** 入力時刻からの補正（分）。出生地なしなら夏時間ぶんのみ */
    correctionMinutes: number
    trueSolar: boolean
  }
  /** 蔵干を選ぶのに使った、直前の節入りと経過日数 */
  zokan: { setsuName: string; setsuUtcMs: number; nextSetsuName: string; nextSetsuUtcMs: number; elapsedDays: number }
  /** 時刻不明で、誕生日当日に節入りがある場合の情報 */
  ambiguousMonth: { termName: string; termUtcMs: number; before: Pillar; after: Pillar } | null
}
