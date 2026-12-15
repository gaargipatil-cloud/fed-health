import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard, Building2, Database, SlidersHorizontal, TrendingUp, ShieldCheck,
  Crosshair, Lock, ShieldAlert, Gauge, GitCompare, Stethoscope, Info, Play,
} from 'lucide-react'
import { MODE } from '../api/client'
import GuidedTour from './GuidedTour'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/hospitals', label: 'Hospitals', icon: Building2 },
  { to: '/locality', label: 'Data locality', icon: Database },
  { to: '/training', label: 'Training', icon: SlidersHorizontal },
  { to: '/results', label: 'Results', icon: TrendingUp },
  { to: '/privacy', label: 'Privacy', icon: ShieldCheck },
  { to: '/attack', label: 'Attack lab', icon: Crosshair },
  { to: '/secure-aggregation', label: 'Secure aggregation', icon: Lock },
  { to: '/security', label: 'Security', icon: ShieldAlert },
  { to: '/efficiency', label: 'Efficiency', icon: Gauge },
  { to: '/compare', label: 'Compare runs', icon: GitCompare },
  { to: '/clinician', label: 'Clinician view', icon: Stethoscope },
  { to: '/limits', label: 'Assumptions & limits', icon: Info },
]

export default function Layout() {
  const [tour, setTour] = useState(false)
  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
        Research prototype using synthetic data. It supports qualified healthcare professionals and does not replace them or diagnose anyone.
      </div>
      <div className="flex flex-1">
        <aside className="w-56 shrink-0 border-r border-slate-200 bg-white p-4">
          <div className="mb-4">
            <div className="text-lg font-semibold text-teal-800">Federated Health</div>
            <div className="text-xs text-slate-500">Privacy-preserving collaboration</div>
          </div>
          <button
            onClick={() => setTour(true)}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            <Play size={14} /> Guided demo
          </button>
          <nav className="flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                    isActive ? 'bg-teal-50 font-medium text-teal-800' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </nav>
          <div
            className={`mt-6 rounded-lg px-3 py-2 text-xs ${
              MODE === 'live' ? 'bg-teal-100 text-teal-900' : 'bg-amber-100 text-amber-900'
            }`}
          >
            {MODE === 'mock' && 'Demo data (simulated, not real results)'}
            {MODE === 'hybrid' && 'Mixed: measured where the backend provides it, simulated elsewhere. Check the badge on each page.'}
            {MODE === 'live' && 'Connected to live backend'}
          </div>
        </aside>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
      <GuidedTour open={tour} onClose={() => setTour(false)} />
    </div>
  )
}