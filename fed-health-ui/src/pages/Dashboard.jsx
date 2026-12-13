import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getDiseases, getHospitals, getLatestRun } from '../api/client'
import StatCard from '../components/StatCard'

const pct = (x) => Math.round(x * 1000) / 10
const STATUS_COLOR = { active: '#0d9488', flagged: '#d97706', dropped: '#94a3b8' }

function Network({ hospitals }) {
  const cx = 200, cy = 150, r = 105
  return (
    <svg viewBox="0 0 400 300" className="h-72 w-full" role="img" aria-label="Hospitals connected to the aggregation server">
      {hospitals.map((h, i) => {
        const a = (2 * Math.PI * i) / hospitals.length - Math.PI / 2
        const x = cx + r * Math.cos(a)
        const y = cy + r * Math.sin(a)
        const color = STATUS_COLOR[h.status] || '#0d9488'
        return (
          <g key={h.id}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke={color} strokeWidth="2" strokeDasharray={h.status === 'dropped' ? '4 4' : undefined} />
            <circle cx={x} cy={y} r="22" fill="white" stroke={color} strokeWidth="3" />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="#0f172a">{h.id.toUpperCase()}</text>
          </g>
        )
      })}
      <circle cx={cx} cy={cy} r="34" fill="#0f766e" />
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize="10" fill="white">Aggregation</text>
      <text x={cx} y={cy + 11} textAnchor="middle" fontSize="10" fill="white">server</text>
    </svg>
  )
}

export default function Dashboard() {
  const [diseases, setDiseases] = useState([])
  const [disease, setDisease] = useState('diabetes')
  const [hospitals, setHospitals] = useState([])
  const [run, setRun] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getDiseases().then(setDiseases).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    Promise.all([getHospitals(disease), getLatestRun(disease)])
      .then(([h, r]) => {
        if (cancelled) return
        setHospitals(h)
        setRun(r)
        setLoading(false)
      })
      .catch((e) => {
        if (cancelled) return
        setError(e.message)
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [disease])

  const last = run && run.history.length ? run.history[run.history.length - 1] : null
  const chartData = run
    ? run.history.map((h) => ({
        round: h.round,
        'Federated model': pct(h.global_accuracy),
        'Local-only average': pct(run.baselines.local_avg),
        'Centralised (reference)': pct(run.baselines.centralised),
      }))
    : []

  return (
    <div>
      <h1 className="text-2xl font-semibold">Network overview</h1>
      <p className="mt-1 text-sm text-slate-600">
        Simulated hospitals train on their own data and share only model updates, never patient records.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {diseases.map((d) => (
          <button
            key={d.id}
            onClick={() => setDisease(d.id)}
            className={`rounded-full border px-4 py-1.5 text-sm ${
              disease === d.id ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {d.name}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Could not load data: {error}
        </div>
      )}
      {loading && <p className="mt-6 text-sm text-slate-500">Loading...</p>}

      {!loading && !error && run && last && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Hospitals" value={hospitals.length} hint="Simulated institutions" />
            <StatCard label="Rounds" value={`${run.round} / ${run.total_rounds}`} hint={run.status} />
            <StatCard label="Federated accuracy" value={`${pct(last.global_accuracy)}%`} tone="good" />
            <StatCard
              label="Gain over local-only"
              value={`+${(pct(last.global_accuracy) - pct(run.baselines.local_avg)).toFixed(1)} pts`}
              hint={`Local average ${pct(run.baselines.local_avg)}%`}
              tone="good"
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-2 text-sm font-semibold text-slate-700">Collaboration network</h2>
              <Network hospitals={hospitals} />
              <div className="mt-2 flex gap-4 text-xs text-slate-600">
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-teal-600" />Active</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-600" />Flagged</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-400" />Dropped</span>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-2 text-sm font-semibold text-slate-700">Accuracy by training round (%)</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="round" tick={{ fontSize: 11 }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="Federated model" stroke="#0d9488" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Local-only average" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                    <Line type="monotone" dataKey="Centralised (reference)" stroke="#6366f1" strokeWidth={2} strokeDasharray="2 4" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <h2 className="mb-2 mt-6 text-sm font-semibold text-slate-700">Participating hospitals</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hospitals.map((h) => (
              <div key={h.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{h.name}</div>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-800">{h.status}</span>
                </div>
                <div className="mt-2 text-sm text-slate-600">{h.patients} synthetic patients</div>
                <div className="text-sm text-slate-600">Local-only accuracy: {pct(h.local_accuracy)}%</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}