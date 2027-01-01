import { useState } from 'react'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { loadRuns, clearRuns } from '../utils/runStore'
import Panel from '../components/Panel'

const pct = (x) => Math.round(x * 1000) / 10
const AGG = { fedavg: 'FedAvg', median: 'Coordinate median', trimmed_mean: 'Trimmed mean' }

const ROWS = [
  ['Disease', (r) => r.diseaseName],
  ['Hospitals', (r) => r.cfg.hospitals],
  ['Rounds', (r) => r.cfg.rounds],
  ['Differential privacy', (r) => (r.cfg.dpEnabled ? `epsilon ${r.cfg.epsilon}` : 'Off')],
  ['Secure aggregation', (r) => (r.cfg.secureAgg ? 'On' : 'Off')],
  ['Malicious hospitals', (r) => r.cfg.maliciousCount],
  ['Offline hospitals', (r) => r.cfg.offline || 0],
  ['Aggregation', (r) => AGG[r.cfg.aggregator]],
  ['Federated accuracy', (r) => `${pct(r.final.accuracy)}%`],
  ['Local-only average', (r) => `${pct(r.final.local)}%`],
  ['Pooled reference', (r) => `${pct(r.final.centralised)}%`],
  ['Privacy budget used', (r) => (r.final.epsilon_spent == null ? 'Not applied' : `epsilon ${r.final.epsilon_spent}`)],
  ['Attack success (AUC)', (r) => `${pct(r.final.attack_auc)}%`],
  ['Data sent (MB)', (r) => r.final.megabytes.toFixed(2)],
  ['Time (seconds)', (r) => r.final.seconds.toFixed(1)],
  ['Flagged / offline at end', (r) => `${r.final.flagged} / ${r.final.dropped}`],
]

function TradeOff({ title, data, xLabel, yLabel }) {
  return (
    <Panel title={title}>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 5, right: 15, left: -5, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis type="number" dataKey="x" name={xLabel} tick={{ fontSize: 11 }} domain={['auto', 'auto']} label={{ value: xLabel, position: 'insideBottom', offset: -10, fontSize: 11 }} />
            <YAxis type="number" dataKey="y" name={yLabel} tick={{ fontSize: 11 }} domain={['auto', 'auto']} label={{ value: yLabel, angle: -90, position: 'insideLeft', fontSize: 11 }} />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <div className="rounded border border-slate-200 bg-white p-2 text-xs shadow">
                    <div className="font-medium">{payload[0].payload.label}</div>
                    <div>{xLabel}: {payload[0].payload.x}</div>
                    <div>{yLabel}: {payload[0].payload.y}</div>
                  </div>
                ) : null
              }
            />
            <Scatter data={data} fill="#0d9488" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  )
}

export default function Compare() {
  const [runs, setRuns] = useState(() => loadRuns())
  const [picked, setPicked] = useState([])

  const toggle = (id) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]))
  const chosen = picked.map((id) => runs.find((r) => r.id === id)).filter(Boolean)

  const clear = () => {
    clearRuns()
    setRuns([])
    setPicked([])
  }

  const privacyAccuracy = runs.map((r) => ({ x: +pct(r.final.attack_auc).toFixed(1), y: +pct(r.final.accuracy).toFixed(1), label: r.label }))
  const commsAccuracy = runs.map((r) => ({ x: +r.final.megabytes.toFixed(2), y: +pct(r.final.accuracy).toFixed(1), label: r.label }))

  return (
    <div>
      <h1 className="text-2xl font-semibold">Compare runs</h1>
      <p className="mt-1 text-sm text-slate-600">
        Every finished training run is saved in this browser. Pick two to compare them side by side, and see the trade-offs between accuracy, privacy and communication.
      </p>

      {!runs.length && (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No saved runs yet. Go to Training, run a few scenarios, then come back here.
        </div>
      )}

      {runs.length > 0 && (
        <div className="mt-4 space-y-4">
          <Panel title={`Saved runs (${runs.length})`} note="Select up to two.">
            <ul className="divide-y text-sm">
              {runs.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2">
                  <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={picked.includes(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.label}`} />
                  <span className="flex-1">{r.label}</span>
                  <span className="text-slate-600">{pct(r.final.accuracy)}%</span>
                </li>
              ))}
            </ul>
            <button onClick={clear} className="mt-3 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
              Clear saved runs
            </button>
          </Panel>

          {chosen.length === 2 && (
            <Panel title="Side by side">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase text-slate-500">
                    <th className="py-2">Measure</th>
                    <th>Run A</th>
                    <th>Run B</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([label, fn]) => {
                    const a = String(fn(chosen[0]))
                    const b = String(fn(chosen[1]))
                    return (
                      <tr key={label} className={`border-b last:border-0 ${a !== b ? 'bg-amber-50' : ''}`}>
                        <td className="py-2 font-medium">{label}</td>
                        <td>{a}</td>
                        <td>{b}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-slate-500">Highlighted rows are where the two runs differ.</p>
            </Panel>
          )}
          {chosen.length === 1 && <p className="text-sm text-slate-500">Select one more run to compare.</p>}

          <div className="grid gap-4 lg:grid-cols-2">
            <TradeOff title="Privacy against accuracy" data={privacyAccuracy} xLabel="Attack success (%), lower is safer" yLabel="Accuracy (%)" />
            <TradeOff title="Communication against accuracy" data={commsAccuracy} xLabel="Data sent (MB)" yLabel="Accuracy (%)" />
          </div>
        </div>
      )}
    </div>
  )
}