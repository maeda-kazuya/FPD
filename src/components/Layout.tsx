import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'

const NAV = [
  { to: '/chart', label: '命式' },
  { to: '/fortune', label: '運勢' },
  { to: '/life', label: '人生' },
  { to: '/compatibility', label: '相性' },
  { to: '/about', label: '解説' },
]

export function Layout() {
  // 鑑定条件は URL クエリにあるので、ページを移っても持ち回る
  const { pathname, search } = useLocation()
  // ページを移ったら先頭から読めるようにする（同じページ内の条件変更では動かさない）
  useEffect(() => {
    // scrollTo は新しいブラウザで Promise を返すので、エフェクトの戻り値にしない
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5">
        <NavLink to={{ pathname: '/', search }} className="group flex items-baseline gap-2">
          <span className="font-serif text-2xl font-semibold tracking-widest text-gold-300">四柱暦</span>
          <span className="text-xs text-mute group-hover:text-gold-200">しちゅうごよみ</span>
        </NavLink>
        <nav aria-label="メインメニュー" className="flex flex-wrap gap-0.5 text-sm sm:gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={{ pathname: item.to, search }}
              className={({ isActive }) =>
                `rounded-full px-3 py-1.5 transition sm:px-3.5 ${
                  isActive ? 'bg-gold-400/20 text-gold-200' : 'text-mute hover:text-gold-200'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1 space-y-6">
        <Outlet />
      </main>
      <footer className="mt-12 border-t border-white/10 pt-5 text-center text-xs text-mute">
        <p>占いは娯楽としてお楽しみください。入力した情報はこの端末の中だけで計算され、外部には送信されません。</p>
      </footer>
    </div>
  )
}
