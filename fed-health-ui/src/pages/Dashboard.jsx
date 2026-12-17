import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getDiseases, getHospitals, getLatestRun } from '../api/client'
import StatCard from '../components/StatCard'
import Network from '../components/Network'
import DiseaseTabs from '../components/DiseaseTabs'
import SourceBadge from '../components/SourceBadge'
import Hero from '../components/Hero'
import ShieldPanel from '../components/ShieldPanel'

const pct = (x) => Math.round(x * 1000) / 10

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
  const gain = last ? +(pct(last.global_accuracy) - pct(run.baselines.local_avg)).toFixed(1) : 0
  const diseaseName = diseases.find((d) => d.id === disease)?.name || 'patient'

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
      {!loading && !error && run && last && (
        <Hero hospitals={hospitals.length} gain={gain} diseaseName={diseaseName} />
      )}

      <div className="mt-4 flex items-center">
        <h2 className="text-lg font-semibold">Network overview</h2>
        <SourceBadge source={run?._source} />
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Simulated hospitals train on their own data and share only model updates, never patient records.
      </p>

      <DiseaseTabs diseases={diseases} value={disease} onChange={setDisease} />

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
            <StatCard
              label="Federated accuracy"
              value={`${pct(last.global_accuracy)}%`}
              tone="good"
              info="Share of correct predictions on held-out test data that no hospital trained on."
            />
            <StatCard
              label="Gain over local-only"
              value={`${gain >= 0 ? '+' : ''}${gain.toFixed(1)} pts`}
              hint={`Local average ${pct(run.baselines.local_avg)}%`}
              tone={gain >= 0 ? 'good' : 'warn'}
              info="Federated accuracy minus the average accuracy of hospitals training alone."
            />
          </div>

          <div className="mt-4">
            <ShieldPanel disease={disease} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
              <h3 className="mb-2 text-sm font-semibold text-slate-800">Collaboration network</h3>
              <Network hospitals={hospitals} />
              <div className="mt-2 flex gap-4 text-xs text-slate-600">
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-teal-600" />Active</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-600" />Flagged</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-400" />Dropped</span>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
              <h3 className="mb-2 text-sm font-semibold text-slate-800">Accuracy by training round (%)</h3>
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

          <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-800">Participating hospitals</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hospitals.map((h) => (
              <div key={h.id} className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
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