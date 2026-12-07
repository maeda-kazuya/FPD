import type { Analysis, Evidence } from './analysis'

export type Theme = 'core' | 'talent' | 'love' | 'money' | 'health' | 'relations' | 'family'

export const THEMES: Theme[] = ['core', 'talent', 'love', 'money', 'health', 'relations', 'family']

/** 鑑定文のルール。条件に合うものを優先度の高い順に選んで、テーマごとの段落にする */
export interface ReadingRule {
  id: string
  theme: Theme
  when: (a: Analysis) => boolean
  /** 高いほど先に出る。命式によって変えてよい */
  priority: number | ((a: Analysis) => number)
  text: (a: Analysis) => string
  evidence: (a: Analysis) => Evidence[]
}

export interface Paragraph {
  id: string
  text: string
  evidence: Evidence[]
}

export type Reading = Record<Theme, Paragraph[]>

export function composeReading(analysis: Analysis, rules: ReadingRule[], limit = 4): Reading {
  const reading = Object.fromEntries(THEMES.map((theme) => [theme, [] as Paragraph[]])) as Reading
  const matched = rules
    .filter((rule) => rule.when(analysis))
    .map((rule, order) => ({
      rule,
      order,
      priority: typeof rule.priority === 'number' ? rule.priority : rule.priority(analysis),
    }))
    .sort((x, y) => y.priority - x.priority || x.order - y.order)
  for (const { rule } of matched) {
    const list = reading[rule.theme]
    if (list.length >= limit) continue
    list.push({ id: rule.id, text: rule.text(analysis), evidence: rule.evidence(analysis) })
  }
  return reading
}
