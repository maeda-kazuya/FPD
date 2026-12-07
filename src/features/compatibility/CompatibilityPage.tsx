import { useSearchParams } from 'react-router'
import { GroupView } from './GroupView'
import { PairView } from './PairView'

type Tab = 'pair' | 'group'

export function CompatibilityPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'group' ? 'group' : 'pair'
  const select = (next: Tab) => {
    const updated = new URLSearchParams(params)
    if (next === 'pair') updated.delete('tab')
    else updated.set('tab', next)
    // 目的は「ふたり」と「グループ」で選べるものが違うので、切り替えたら既定に戻す
    updated.delete('goal')
    setParams(updated, { replace: true })
  }
  const tabs = (
    <div role="tablist" aria-label="相性の種類" className="inline-flex rounded-full border border-white/15 p-1">
      {(
        [
          ['pair', 'ふたり'],
          ['group', 'グループ'],
        ] as const
      ).map(([key, label]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={key === tab}
          onClick={() => select(key)}
          className={`cursor-pointer rounded-full px-5 py-1.5 text-sm transition ${
            key === tab ? 'bg-gold-400/25 text-gold-200' : 'text-mute hover:text-gold-200'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
  // key で切り替えると、編集中のフォームの状態がタブをまたがない
  return tab === 'group' ? <GroupView key="group" tabs={tabs} /> : <PairView key="pair" tabs={tabs} />
}
