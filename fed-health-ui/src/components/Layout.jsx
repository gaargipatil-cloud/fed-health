import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Building2, Database, SlidersHorizontal, TrendingUp, ShieldCheck,
  Crosshair, Lock, ShieldAlert, Gauge, GitCompare, Stethoscope, Info, Play, Menu, X, Network,
} from 'lucide-react'
import { MODE } from '../api/client'
import { getTheme, applyTheme, saveTheme } from '../utils/theme'
import GuidedTour from './GuidedTour'
import ErrorBoundary from './ErrorBoundary'
import ThemeToggle from './ThemeToggle'

const NAV = [
  { group: 'Overview', items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/hospitals', label: 'Hospitals', icon: Building2 },
    { to: '/locality', label: 'Data locality', icon: Database },
  ] },
  { group: 'Federation', items: [
    { to: '/training', label: 'Training', icon: SlidersHorizontal },
    { to: '/results', label: 'Results', icon: TrendingUp },
    { to: '/compare', label: 'Compare runs', icon: GitCompare },
  ] },
  { group: 'Privacy and security', items: [
    { to: '/privacy', label: 'Privacy', icon: ShieldCheck },
    { to: '/attack', label: 'Attack lab', icon: Crosshair },
    { to: '/secure-aggregation', label: 'Secure aggregation', icon: Lock },
    { to: '/security', label: 'Security', icon: ShieldAlert },
    { to: '/efficiency', label: 'Efficiency', icon: Gauge },
  ] },
  { group: 'Clinical', items: [
    { to: '/clinician', label: 'Clinician view', icon: Stethoscope },
    { to: '/limits', label: 'Assumptions & limits', icon: Info },
  ] },
]

function SidebarContent({ onNavigate, onTour, theme, onToggleTheme }) {
  return (
    <div className="flex h-full flex-col">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 text-ink-950 shadow-lg shadow-teal-500/30">
          <Network size={20} />
        </div>
        <div>
          <div className="text-base font-semibold leading-tight text-white">Federated Health</div>
          <div className="text-[11px] text-slate-400">Privacy-preserving collaboration</div>
        </div>
      </div>

      <button
        onClick={onTour}
        className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 px-3 py-2.5 text-sm font-semibold text-ink-950 shadow-lg shadow-teal-500/20 transition hover:brightness-110"
      >
        <Play size={14} /> Guided demo
      </button>

      <nav className="flex-1 space-y-4 overflow-y-auto pr-1">
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">{g.group}</div>
            <div className="flex flex-col gap-0.5">
              {g.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg border-l-2 px-3 py-2 text-sm transition ${
                      isActive
                        ? 'border-teal-400 bg-white/10 font-medium text-white'
                        : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon size={16} />
                  {label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <ThemeToggle theme={theme} onToggle={onToggleTheme} className="mt-3 text-slate-300 hover:bg-white/5 hover:text-white" />

      <div
        className={`mt-2 rounded-xl px-3 py-2 text-[11px] leading-snug ${
          MODE === 'live' ? 'bg-teal-400/15 text-teal-200' : 'bg-amber-400/15 text-amber-200'
        }`}
      >
        {MODE === 'mock' && 'Demo data: simulated, not real results.'}
        {MODE === 'hybrid' && 'Mixed: measured where the backend provides it, simulated elsewhere. Check the badge on each page.'}
        {MODE === 'live' && 'Connected to the live backend.'}
      </div>
    </div>
  )
}

export default function Layout() {
  const [tour, setTour] = useState(false)
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState(getTheme())
  const location = useLocation()

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    saveTheme(next)
    setTheme(next)
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-ink-950 px-4 py-1.5 text-center text-[11px] text-slate-300">
        Research prototype using synthetic data. Decision support for qualified healthcare professionals, not a diagnosis.
      </div>

      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 bg-gradient-to-b from-ink-900 to-ink-800 p-4 lg:block">
          <div className="sticky top-4 h-[calc(100vh-3rem)]">
            <SidebarContent onNavigate={() => {}} onTour={() => setTour(true)} theme={theme} onToggleTheme={toggleTheme} />
          </div>
        </aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
            <aside className="relative h-full w-72 bg-gradient-to-b from-ink-900 to-ink-800 p-4">
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 text-slate-300">
                <X size={18} />
              </button>
              <SidebarContent
                onNavigate={() => setOpen(false)}
                onTour={() => { setOpen(false); setTour(true) }}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1">
          <div className="flex items-center gap-3 border-b border-slate-200/70 bg-white/70 px-4 py-3 backdrop-blur lg:hidden">
            <button onClick={() => setOpen(true)} aria-label="Open menu" className="text-slate-700"><Menu size={20} /></button>
            <span className="font-semibold text-teal-800">Federated Health</span>
          </div>
          <div key={location.pathname} className="fade-up p-4 sm:p-6">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>

      <GuidedTour open={tour} onClose={() => setTour(false)} />
    </div>
  )
}