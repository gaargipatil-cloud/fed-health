import SourceBadge from '../components/SourceBadge'
import { useEffect, useState } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getEfficiencyReport } from '../api/client'
import useDiseases from '../hooks/useDiseases'
import DiseaseTabs from '../components/DiseaseTabs'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'

const pct = (x) => Math.round(x * 1000) / 10
const kb = (b) => Math.round(b / 1024)

function Chart({ children, data, xKey, xLabel, domain }) {
  return (
    <div className="h-60">
      <ResponsiveContainer width="100%" height="100%">
        {children(data, xKey, xLabel, domain)}
      </ResponsiveContainer>
    </div>
  )
}

export default function Efficiency() {
  const { diseases } = useDiseases()
  const [disease, setDisease] = useState('diabetes')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setReport(null)
    setError('')
    getEfficiencyReport(disease)
      .then((r) => { if (!cancelled) setReport(r) })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [disease])

  const overhead = report ? Math.round(((report.overhead.secure_bytes - report.overhead.plain_bytes) / report.overhead.plain_bytes) * 100) : 0
  const margin = { top: 5, right: 10, left: -10, bottom: 15 }
  const xAxis = <XAxis dataKey="hospitals" tick={{ fontSize: 11 }} label={{ value: 'Hospitals', position: 'insideBottom', offset: -8, fontSize: 11 }} />

  return (
    <div>
      <h1 className="text-2xl font-semibold">Communication and scalability <SourceBadge source={report?._source} /></h1>
      <p className="mt-1 text-sm text-slate-600">
        How much data is exchanged, how long a round takes, and what happens as more hospitals join.
      </p>
      <DiseaseTabs diseases={diseases} value={disease} onChange={setDisease} />

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not load the report: {error}</div>}
      {!report && !error && <p className="mt-6 text-sm text-slate-500">Loading...</p>}

      {report && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard label="Data per round, 6 hospitals" value={`${kb(report.overhead.plain_bytes)} KB`} hint="Without secure aggregation" />
            <StatCard label="With secure aggregation" value={`${kb(report.overhead.secure_bytes)} KB`} hint={`+${overhead}% overhead`} tone="warn" />
            <StatCard label="Raw patient records shared" value="0" hint="Only model updates leave a hospital" tone="good" />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Panel title="Data sent per round (KB)">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.rows.map((r) => ({ hospitals: r.hospitals, 'KB per round': kb(r.bytes_per_round) }))} margin={margin}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    {xAxis}
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="KB per round" fill="#0d9488" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
            <Panel title="Time per round (seconds)">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.rows.map((r) => ({ hospitals: r.hospitals, 'Seconds per round': r.seconds_per_round }))} margin={margin}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    {xAxis}
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="Seconds per round" stroke="#6366f1" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>
            <Panel title="Accuracy as hospitals join (%)">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.rows.map((r) => ({ hospitals: r.hospitals, 'Accuracy (%)': pct(r.accuracy) }))} margin={margin}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    {xAxis}
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="Accuracy (%)" stroke="#d97706" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}