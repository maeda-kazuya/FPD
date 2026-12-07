import { useMemo } from 'react'
import { analyze } from '../core/analysis'
import type { Analysis } from '../core/analysis'
import { buildChart } from '../core/chart'
import type { Person } from './person'
import { personToInput } from './person'

/** 人から命式と分析を作る。同じ人なら作り直さない */
export function useAnalysis(person: Person | null): Analysis | null {
  return useMemo(() => (person ? analyze(buildChart(personToInput(person))) : null), [person])
}

export const analysisOf = (person: Person) => analyze(buildChart(personToInput(person)))

/** 系列の色（dataviz の検証ツールで、暗い背景・色覚多様性での区別を確認済み） */
export const SERIES_COLORS = { a: '#c08d27', b: '#5b8ff0' } as const
