import type { Fortune } from '../../core/fortune'

/** 点数の内訳。基準 60 点からの加減を横棒で示す */
export function Factors({ fortune }: { fortune: Fortune }) {
  const max = Math.max(8, ...fortune.factors.map((f) => Math.abs(f.delta)))
  return (
    <details className="group mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
      <summary className="cursor-pointer list-none text-gold-300 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="mr-1 inline-block transition group-open:rotate-90">
          ▸
        </span>
        なぜ {fortune.scores.overall} 点？（点数の内訳）
      </summary>
      <table className="mt-3 w-full text-left">
        <caption className="sr-only">総合点の内訳</caption>
        <tbody>
          <tr className="text-mute">
            <th scope="row" className="py-1 pr-2 font-normal">基準</th>
            <td />
            <td className="w-12 text-right tabular-nums">60</td>
          </tr>
          {fortune.factors.map((f) => (
            <tr key={f.label}>
              <th scope="row" className="py-1 pr-2 font-normal">{f.label}</th>
              <td className="w-24 sm:w-40">
                <div className="relative h-2" aria-hidden="true">
                  <span className="absolute inset-y-0 left-1/2 w-px bg-white/25" />
                  <span
                    className={`absolute inset-y-0 rounded-sm ${f.delta >= 0 ? 'left-1/2 bg-gold-300' : 'right-1/2 bg-white/35'}`}
                    style={{ width: `${(Math.abs(f.delta) / max) * 50}%` }}
                  />
                </div>
              </td>
              <td className={`w-12 text-right tabular-nums ${f.delta >= 0 ? 'text-gold-200' : 'text-mute'}`}>
                {f.delta > 0 ? '+' : f.delta < 0 ? '−' : '±'}
                {Math.abs(f.delta)}
              </td>
            </tr>
          ))}
          <tr className="border-t border-white/10">
            <th scope="row" className="pt-2 pr-2">総合点</th>
            <td />
            <td className="pt-2 text-right font-serif text-gold-200 tabular-nums">{fortune.scores.overall}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-xs text-mute">0〜100 点の範囲に収めています。仕事・恋愛・金運・健康は、同じ要素をテーマごとの重みで計算しています。</p>
    </details>
  )
}
