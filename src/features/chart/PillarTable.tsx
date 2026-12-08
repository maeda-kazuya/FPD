import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { BranchChar, StemChar } from '../../components/Kanshi'
import { BRANCH_READINGS, STEM_READINGS, TEN_GODS, TWELVE_STAGES } from '../../core/constants'
import type { ShinsatsuHit } from '../../core/analysis'
import type { Chart, PillarDetail, PillarKey } from '../../core/types'
import { SHINSATSU_TEXTS } from '../../content/shinsatsu'

const COLUMNS = [
  { key: 'year', label: '年柱', sub: '祖先・幼少期' },
  { key: 'month', label: '月柱', sub: '仕事・社会' },
  { key: 'day', label: '日柱', sub: '自分・伴侶' },
  { key: 'hour', label: '時柱', sub: '子ども・晩年' },
] as const

const ROWS: { label: string; render: (p: PillarDetail, isDay: boolean, key?: PillarKey) => ReactNode }[] = [
  {
    label: '通変星',
    render: (p, isDay) =>
      isDay ? <span className="text-gold-300">日主</span> : <span>{TEN_GODS[p.stemGod!]}</span>,
  },
  {
    label: '天干',
    render: (p) => (
      <span className="flex flex-col items-center">
        <StemChar stem={p.stem} className="font-serif text-4xl leading-tight sm:text-5xl" />
        <span className="text-[11px] text-mute">{STEM_READINGS[p.stem]}</span>
      </span>
    ),
  },
  {
    label: '地支',
    render: (p) => (
      <span className="flex flex-col items-center">
        <BranchChar branch={p.branch} className="font-serif text-4xl leading-tight sm:text-5xl" />
        <span className="text-[11px] text-mute">{BRANCH_READINGS[p.branch]}</span>
      </span>
    ),
  },
  {
    label: '蔵干',
    render: (p) => (
      <span className="flex justify-center gap-0.5 font-serif text-sm sm:gap-1 sm:text-lg">
        {p.hidden.map((stem, i) => (
          <StemChar
            key={i}
            stem={stem}
            className={i === p.activeIndex ? 'rounded border-b-2 border-gold-300 px-0.5' : 'px-0.5 opacity-45'}
          />
        ))}
      </span>
    ),
  },
  { label: '蔵干の星', render: (p) => TEN_GODS[p.branchGod] },
  { label: '十二運', render: (p) => TWELVE_STAGES[p.stage] },
]

/** 命式表。compact は相性ページ用の干支だけの表示 */
export function PillarTable({ chart, compact = false, shinsatsu }: { chart: Chart; compact?: boolean; shinsatsu?: ShinsatsuHit[] }) {
  const namesAt = (key: PillarKey) =>
    (shinsatsu ?? []).filter((h) => h.pillars.includes(key)).map((h) => SHINSATSU_TEXTS[h.kind].name)
  const rows = compact
    ? ROWS.slice(1, 3)
    : shinsatsu
      ? [
          ...ROWS,
          {
            label: '神殺',
            render: (_: PillarDetail, __: boolean, key?: PillarKey) => (
              <span className="flex flex-col items-center gap-0.5 text-[11px] leading-tight text-gold-200 sm:text-xs">
                {namesAt(key!).length ? namesAt(key!).map((name) => <span key={name}>{name}</span>) : <span className="text-mute">—</span>}
              </span>
            ),
          },
        ]
      : ROWS
  return (
    <div
      role="table"
      aria-label="命式表"
      className={`grid items-center gap-x-1 gap-y-2 text-center text-sm ${
        compact ? 'grid-cols-4' : 'grid-cols-[4.5rem_repeat(4,minmax(0,1fr))] sm:grid-cols-[6rem_repeat(4,minmax(0,1fr))]'
      }`}
    >
      <div role="row" className="contents">
        {!compact && <div role="columnheader" />}
        {COLUMNS.map((column) => (
          <div
            key={column.key}
            role="columnheader"
            className={`rounded-t-lg border-b pb-1.5 ${
              column.key === 'day' ? 'border-gold-400 text-gold-200' : 'border-white/15 text-ink'
            }`}
          >
            <div className="font-serif text-base">{column.label}</div>
            {!compact && <div className="text-[10px] text-mute">{column.sub}</div>}
          </div>
        ))}
      </div>
      {rows.map((row) => (
        <div role="row" className="contents" key={row.label}>
          {!compact && (
            <div role="rowheader" className="text-left text-xs text-mute">
              {row.label}
            </div>
          )}
          {COLUMNS.map((column) => {
            const pillar = chart.pillars[column.key]
            return (
              <div role="cell" key={column.key} className={column.key === 'day' ? 'rounded bg-gold-400/[0.07] py-1' : 'py-1'}>
                {pillar ? (
                  <Fragment>{row.render(pillar, column.key === 'day', column.key)}</Fragment>
                ) : (
                  <span className="text-mute" title="出生時刻が不明のため時柱は出していません">
                    —
                  </span>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
