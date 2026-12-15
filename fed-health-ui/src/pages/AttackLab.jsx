import SourceBadge from '../components/SourceBadge'
import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getAttackLab } from '../api/client'
import useDiseases from '../hooks/useDiseases'
import DiseaseTabs from '../components/DiseaseTabs'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'

const pct = (x) => Math.round(x * 1000) / 10

function Meter({ value }) {
  const position = Math.min(100, Math.max(0, ((value - 0.5) / 0.5) * 100))
  return (
    <div>
      <div className="relative h-4 rounded-full" style={{ background: 'linear-gradient(to right, #14b8a6, #fbbf24, #ef4444)' }}>
        <div className="absolute h-6 w-1 rounded bg-slate-900" style={{ top: '-4px', left: `calc(${position}% - 2px)` }} />
      </div>
      <div className="mt-1 flex justify-between text-xs text-slate-500">
        <span>50% (guessing)</span><span>75%</span><span>100% (always right)</span>
      </div>
    </div>
  )
}

export default function AttackLab() {
  const { diseases } = useDiseases()
  const [disease, setDisease] = useState('diabetes')
  const [protect, setProtect] = useState(true)
  const [epsilon, setEpsilon] = useState(2)
  const [data, setData] = useState(null)
  const [base, setBase] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setError('')
    Promise.all([getAttackLab(disease, protect ? epsilon : null), getAttackLab(disease, null)])
      .then(([cur, none]) => { if (!cancelled) { setData(cur); setBase(none) } })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [disease, protect, epsilon])

  const chartData = data
    ? data.bins.map((b) => ({ score: b.label, 'Records used in training': b.members, 'Records not used': b.non_members }))
    : []

  return (
    <div>
      <h1 className="text-2xl font-semibold">Attack lab <SourceBadge source={data?._source} /></h1>
      <p className="mt-1 text-sm text-slate-600">
        An attacker looks at the model and tries to guess whether a particular person's record was used to train it (a membership inference attack). If the model leaks, the attacker succeeds. This page measures how well.
      </p>
      <DiseaseTabs diseases={diseases} value={disease} onChange={setDisease} />

      <div className="mt-4 flex flex-wrap items-center gap-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={protect} onChange={(e) => setProtect(e.target.checked)} />
          Privacy protection (differential privacy)
        </label>
        {protect && (
          <label className="flex items-center gap-3 text-sm text-slate-700">
            Epsilon {epsilon.toFixed(1)}
            <input type="range" min="0.5" max="10" step="0.5" value={epsilon} className="accent-teal-700" onChange={(e) => setEpsilon(Number(e.target.value))} />
            <span className="text-xs text-slate-500">lower = stronger privacy</span>
          </label>
        )}
      </div>

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not run the attack: {error}</div>}
      {!data && !error && <p className="mt-6 text-sm text-slate-500">Running the attack...</p>}

      {data && base && (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-1">
            <Panel title="Attacker success" info="AUC of the attack: the chance the attacker ranks a real training record above a record that was not used. 50% is pure guessing.">
              <div className="mb-3 text-4xl font-semibold text-slate-900">{pct(data.auc)}%</div>
              <Meter value={data.auc} />
            </Panel>
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="No protection" value={`${pct(base.auc)}%`} tone="warn" />
              <StatCard label="With protection" value={protect ? `${pct(data.auc)}%` : 'Off'} tone="good" />
            </div>
            <Panel title="How to read this">
              <ul className="list-disc space-y-2 pl-4 text-sm text-slate-600">
                <li>The attacker scores each record by how confident the model is about it.</li>
                <li>With no protection, records used in training tend to score higher, so the two shapes separate.</li>
                <li>With protection, the shapes overlap and the attacker can do little better than guessing.</li>
              </ul>
            </Panel>
          </div>

          <div className="lg:col-span-2">
            <Panel title="Attack scores: records used in training against records not used" note="Taller overlap means the attacker cannot tell them apart.">
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 15 }} barCategoryGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="score" tick={{ fontSize: 11 }} label={{ value: 'Attack score (model confidence)', position: 'insideBottom', offset: -8, fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} verticalAlign="top" />
                    <Bar dataKey="Records used in training" fill="#dc2626" fillOpacity={0.65} />
                    <Bar dataKey="Records not used" fill="#64748b" fillOpacity={0.65} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>
        </div>
      )}
    </div>
  )
}