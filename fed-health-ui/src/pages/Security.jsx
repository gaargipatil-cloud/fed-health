import { useEffect, useState } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getSecurityReport } from '../api/client'
import useDiseases from '../hooks/useDiseases'
import DiseaseTabs from '../components/DiseaseTabs'
import Panel from '../components/Panel'
import SourceBadge from '../components/SourceBadge'

const pct = (x) => Math.round(x * 1000) / 10
const AGG = { fedavg: 'FedAvg', median: 'Coordinate median', trimmed_mean: 'Trimmed mean' }

export default function Security() {
  const { diseases } = useDiseases()
  const [disease, setDisease] = useState('diabetes')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setReport(null)
    setError('')
    getSecurityReport(disease)
      .then((r) => { if (!cancelled) setReport(r) })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [disease])

  const counts = report ? [...new Set(report.rows.map((r) => r.attackers))].sort((a, b) => a - b) : []
  const barData = counts.map((n) => {
    const row = { attackers: n === 0 ? 'No attackers' : `${n} malicious` }
    Object.keys(AGG).forEach((k) => {
      const r = report.rows.find((x) => x.attackers === n && x.aggregator === k)
      row[AGG[k]] = r ? pct(r.accuracy) : null
    })
    return row
  })

  return (
    <div>
      <h1 className="text-2xl font-semibold">Security and robustness <SourceBadge source={report?._source} /></h1>
      <p className="mt-1 text-sm text-slate-600">
        The server treats every hospital's update as untrusted. This page shows what happens when some hospitals send harmful updates or go offline.
      </p>
      <DiseaseTabs diseases={diseases} value={disease} onChange={setDisease} />

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not load the report: {error}</div>}
      {!report && !error && <p className="mt-6 text-sm text-slate-500">Loading...</p>}

      {report && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Accuracy under attack (%)" note="A standard average (FedAvg) is easily pulled off course. Robust methods limit the influence of outlying updates.">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="attackers" tick={{ fontSize: 11 }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="FedAvg" fill="#dc2626" />
                    <Bar dataKey="Coordinate median" fill="#0d9488" />
                    <Bar dataKey="Trimmed mean" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Hospitals going offline" note="Training continues when some hospitals drop out. Accuracy falls gradually, not suddenly.">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.dropouts.map((d) => ({ offline: d.offline, 'Accuracy (%)': pct(d.accuracy) }))} margin={{ top: 5, right: 10, left: -10, bottom: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="offline" tick={{ fontSize: 11 }} label={{ value: 'Hospitals offline', position: 'insideBottom', offset: -8, fontSize: 11 }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="Accuracy (%)" stroke="#0d9488" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <Panel title="All scenarios">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-slate-500">
                  <th className="py-2">Malicious hospitals</th>
                  <th>Method</th>
                  <th>Accuracy</th>
                  <th>Detected and flagged</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-2">{r.attackers}</td>
                    <td>{AGG[r.aggregator] || r.aggregator}</td>
                    <td>{pct(r.accuracy)}%</td>
                    <td>{r.attackers === 0 ? 'Not applicable' : r.detected ? `${r.detected} of ${r.attackers}` : 'Not detected'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
      )}
    </div>
  )
}