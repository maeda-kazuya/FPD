import { useSearchParams } from 'react-router'
import type { Gender } from '../core/types'

/** 大運の向きを決めるための性別をたずねる。選ぶと URL に保存する */
export function GenderPrompt({ purpose }: { purpose: string }) {
  const [params, setParams] = useSearchParams()
  const choose = (gender: Gender) => {
    const updated = new URLSearchParams(params)
    updated.set('g', gender)
    setParams(updated, { replace: true })
  }
  return (
    <div>
      <p className="text-sm text-mute">
        {purpose}は、生まれ年の陰陽と性別で巡る向きが決まる「大運」をもとにしています。表示するには性別を選んでください（大運の計算にだけ使います）。
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn-ghost" onClick={() => choose('f')}>
          女性
        </button>
        <button type="button" className="btn-ghost" onClick={() => choose('m')}>
          男性
        </button>
      </div>
    </div>
  )
}
