import { Suspense, lazy } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { HomePage } from './features/input/HomePage'

// 文章データが大きいので、ページごとに分けて読み込む
const ChartPage = lazy(() => import('./features/chart/ChartPage').then((m) => ({ default: m.ChartPage })))
const FortunePage = lazy(() => import('./features/fortune/FortunePage').then((m) => ({ default: m.FortunePage })))
const LifePage = lazy(() => import('./features/life/LifePage').then((m) => ({ default: m.LifePage })))
const CompatibilityPage = lazy(() =>
  import('./features/compatibility/CompatibilityPage').then((m) => ({ default: m.CompatibilityPage })),
)
const AboutPage = lazy(() => import('./features/about/AboutPage').then((m) => ({ default: m.AboutPage })))

function Loading() {
  return (
    <p className="card text-center text-sm text-mute" role="status">
      鑑定を準備しています…
    </p>
  )
}

/** HashRouter を使い、どの静的ホストでもリライト設定なしで動くようにする */
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="chart" element={<Suspense fallback={<Loading />}><ChartPage /></Suspense>} />
          <Route path="fortune" element={<Suspense fallback={<Loading />}><FortunePage /></Suspense>} />
          <Route path="life" element={<Suspense fallback={<Loading />}><LifePage /></Suspense>} />
          <Route path="compatibility" element={<Suspense fallback={<Loading />}><CompatibilityPage /></Suspense>} />
          <Route path="about" element={<Suspense fallback={<Loading />}><AboutPage /></Suspense>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
