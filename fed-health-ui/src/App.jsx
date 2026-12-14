import Locality from './pages/Locality'
import {Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Hospitals from './pages/Hospitals'
import Training from './pages/Training'
import Results from './pages/Results'
import Privacy from './pages/Privacy'
import AttackLab from './pages/AttackLab'
import SecureAgg from './pages/SecureAgg'
import Security from './pages/Security'
import Efficiency from './pages/Efficiency'
import Compare from './pages/Compare'
import Clinician from './pages/Clinician'
import Limits from './pages/Limits'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
              <Route path="locality" element={<Locality />} />
        <Route index element={<Dashboard />} />
        <Route path="hospitals" element={<Hospitals />} />
        <Route path="training" element={<Training />} />
        <Route path="results" element={<Results />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="attack" element={<AttackLab />} />
        <Route path="secure-aggregation" element={<SecureAgg />} />
        <Route path="security" element={<Security />} />
        <Route path="efficiency" element={<Efficiency />} />
        <Route path="compare" element={<Compare />} />
        <Route path="clinician" element={<Clinician />} />
        <Route path="limits" element={<Limits />} />
      </Route>
    </Routes>
  )
}