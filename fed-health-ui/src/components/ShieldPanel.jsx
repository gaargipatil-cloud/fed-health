import { useEffect, useId, useState } from 'react'
import { getAttackLab } from '../api/client'
import Panel from './Panel'
import SourceBadge from './SourceBadge'

function Gauge({ value, label, sub }) {
  const gradientId = useId().replace(/:/g, '')
  const t = Math.min(1, Math.max(0, (value - 0.5) / 0.5)) // 0.5 (guessing) to 1.0 (always right)
  const angle = Math.PI * (1 - t)
  const nx = 100 + 62 * Math.cos(angle)
  const ny = 100 - 62 * Math.sin(angle)

  return (
    <div className="text-center">
      <svg viewBox="0 0 200 120" className="mx-auto w-full max-w-[230px]" role="img" aria-label={`${label}: attacker success ${(value * 100).toFixed(1)} percent`}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#14b8a6" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke={`url(#${gradientId})`} strokeWidth="14" strokeLinecap="round" />
        <line x1="100" y1="100" x2={nx} y2={ny} stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <circle cx="100" cy="100" r="6" fill="currentColor" />
        <text x="14" y="116" fontSize="9" fill="#94a3b8">50%</text>
        <text x="170" y="116" fontSize="9" fill="#94a3b8">100%</text>
      </svg>
      <div className="num text-2xl font-semibold">{(value * 100).toFixed(1)}%</div>
      <div className="text-sm font-medium">{label}</div>
      <div className="text-xs text-slate-500">{sub}</div>
    </div>
  )
}

export default function ShieldPanel({ disease }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    let cancelled = false
    setData(null)
    Promise.all([getAttackLab(disease, null), getAttackLab(disease, 2)])
      .then(([open, shielded]) => { if (!cancelled) setData({ open, shielded }) })
      .catch(() => { if (!cancelled) setData(false) })
    return () => { cancelled = true }
  }, [disease])

  if (data === false) return null
  if (!data) return <p className="mt-4 text-sm text-slate-500">Measuring privacy risk...</p>

  const before = data.open.auc
  const after = data.shielded.auc

  return (
    <Panel
      title={<>Privacy shield <SourceBadge source={data.open._source} /></>}
      info="A membership inference attack tries to guess whether a person's record was used to train the model. 50% means the attacker is only guessing. Higher means the model leaks more."
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <Gauge value={before} label="No protection" sub="Attacker success" />
        <Gauge value={after} label="With privacy protection" sub="Differential privacy, epsilon 2" />
      </div>
      <p className="mt-3 text-sm text-slate-600">
        Protection brings attacker success from <span className="num font-semibold">{(before * 100).toFixed(1)}%</span> down to{' '}
        <span className="num font-semibold">{(after * 100).toFixed(1)}%</span>. The Attack lab explores this in detail.
      </p>
    </Panel>
  )
}