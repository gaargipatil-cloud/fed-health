import SourceBadge from '../components/SourceBadge'
import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts'
import { getPrivacyReport } from '../api/client'
import useDiseases from '../hooks/useDiseases'
import DiseaseTabs from '../components/DiseaseTabs'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'

const pct = (x) => Math.round(x * 1000) / 10

export default function Privacy() {
  const { diseases } = useDiseases()
  const [disease, setDisease] = useState('diabetes')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setReport(null)
    setError('')
    getPrivacyReport(disease)
      .then((r) => { if (!cancelled) setReport(r) })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [disease])

  const mid = report ? report.points.find((p) => p.epsilon === 2) || report.points[Math.floor(report.points.length / 2)] : null
  const chartData = report
    ? report.points.map((p) => ({
        epsilon: p.epsilon,
        'Model accuracy (%)': pct(p.accuracy),
        'Attack success (AUC x 100)': pct(p.attack_auc),
      }))
    : []

  return (
    <div>
      <h1 className="text-2xl font-semibold">Privacy risk <SourceBadge source={report?._source} /></h1>
      <p className="mt-1 text-sm text-slate-600">
        Stronger privacy protection adds noise to what hospitals share. This page shows what that costs in accuracy and how much it reduces what an attacker can learn.
      </p>
      <DiseaseTabs diseases={diseases} value={disease} onChange={setDisease} />

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not load the report: {error}</div>}
      {!report && !error && <p className="mt-6 text-sm text-slate-500">Loading...</p>}

      {report && mid && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Attack success, no protection" value={`${pct(report.no_privacy.attack_auc)}`} hint="AUC x 100 (50 = guessing)" tone="warn" />
            <StatCard label={`Attack success at epsilon ${mid.epsilon}`} value={`${pct(mid.attack_auc)}`} hint="Closer to 50 is safer" tone="good" />
            <StatCard label="Accuracy, no protection" value={`${pct(report.no_privacy.accuracy)}%`} />
            <StatCard label={`Accuracy at epsilon ${mid.epsilon}`} value={`${pct(mid.accuracy)}%`} hint={`Cost: ${(pct(report.no_privacy.accuracy) - pct(mid.accuracy)).toFixed(1)} pts`} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Panel title="Privacy budget (epsilon) against accuracy and attack success">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 15 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="epsilon" tick={{ fontSize: 11 }} label={{ value: 'Epsilon (lower = stronger privacy)', position: 'insideBottom', offset: -8, fontSize: 11 }} />
                      <YAxis domain={[40, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} verticalAlign="top" />
                      <ReferenceLine y={50} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: 'Guessing (50)', fontSize: 10, fill: '#64748b', position: 'insideBottomRight' }} />
                      <Line type="monotone" dataKey="Model accuracy (%)" stroke="#0d9488" strokeWidth={2} />
                      <Line type="monotone" dataKey="Attack success (AUC x 100)" stroke="#dc2626" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </div>

            <Panel title="How to read this">
              <ul className="list-disc space-y-2 pl-4 text-sm text-slate-600">
                <li><strong>Epsilon</strong> is the privacy budget. A smaller value means more noise and stronger protection.</li>
                <li><strong>Attack success</strong> measures how well an attacker can tell whether a person's record was used for training (a membership inference attack). 50 means no better than a coin flip. Higher means more leakage.</li>
                <li>The trade-off is real: more protection usually lowers accuracy. This chart helps choose a sensible balance.</li>
              </ul>
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}