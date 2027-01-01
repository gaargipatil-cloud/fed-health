import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { loadRuns } from '../utils/runStore'
import { USE_MOCK } from '../api/client'

export default function StatusStrip() {
  const { pathname } = useLocation()
  // Re-read the saved runs whenever the page changes
  const rounds = useMemo(() => loadRuns().reduce((s, r) => s + (r.cfg?.rounds || 0), 0), [pathname])

  return (
    <div className="mt-6 space-y-1 border-t border-slate-200 pt-3 text-xs text-slate-600">
      <div className="flex justify-between"><span>Consortium</span><span className="font-medium text-teal-700">{USE_MOCK ? 'Simulated' : 'Live'}</span></div>
      <div className="flex justify-between"><span>Rounds aggregated</span><span className="font-medium">{rounds}</span></div>
      <div className="flex justify-between"><span>Raw records shared</span><span className="font-medium">0</span></div>
    </div>
  )
}