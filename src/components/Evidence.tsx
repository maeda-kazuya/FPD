import type { Evidence } from '../core/analysis'

/** 鑑定の根拠を開閉表示する */
export function EvidenceList({ items, label = '根拠を見る' }: { items: Evidence[]; label?: string }) {
  if (items.length === 0) return null
  return (
    <details className="group mt-1.5 text-xs">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-2 py-0.5 text-gold-300/80 hover:bg-gold-400/10 hover:text-gold-200 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="transition group-open:rotate-90">
          ▸
        </span>
        {label}
      </summary>
      <ul className="mt-1.5 space-y-1 rounded-lg border border-gold-400/15 bg-night-950/50 p-2.5">
        {items.map((item, i) => (
          <li key={i} className="grid gap-x-3 sm:grid-cols-[minmax(8rem,auto)_1fr]">
            <span className="text-gold-200">{item.label}</span>
            <span className="text-mute">{item.detail}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}
