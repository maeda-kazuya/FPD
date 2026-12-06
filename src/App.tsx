import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { AboutPage } from './features/about/AboutPage'
import { ChartPage } from './features/chart/ChartPage'
import { CompatibilityPage } from './features/compatibility/CompatibilityPage'
import { FortunePage } from './features/fortune/FortunePage'
import { HomePage } from './features/input/HomePage'

/** HashRouter を使い、どの静的ホストでもリライト設定なしで動くようにする */
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="chart" element={<ChartPage />} />
          <Route path="fortune" element={<FortunePage />} />
          <Route path="compatibility" element={<CompatibilityPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
