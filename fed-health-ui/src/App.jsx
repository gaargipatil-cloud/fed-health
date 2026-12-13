import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Training from './pages/Training'
import Results from './pages/Results'
import Privacy from './pages/Privacy'
import Security from './pages/Security'
import Efficiency from './pages/Efficiency'
import Clinician from './pages/Clinician'
import Limits from './pages/Limits'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="training" element={<Training />} />
        <Route path="results" element={<Results />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="security" element={<Security />} />
        <Route path="efficiency" element={<Efficiency />} />
        <Route path="clinician" element={<Clinician />} />
        <Route path="limits" element={<Limits />} />
      </Route>
    </Routes>
  )
}