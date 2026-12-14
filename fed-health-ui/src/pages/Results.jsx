import SourceBadge from '../components/SourceBadge'
import { useEffect, useState } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getResults } from '../api/client'
import Panel from '../components/Panel'
import DiseaseTabs from '../components/DiseaseTabs'

const pct = (x) => Math.round(x * 1000) / 10

export default function Results() {
  const [rows, setRows] = useState([])
  const [selected, setSelected] = useState('diabetes')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getResults()
      .then((r) => { setRows(r); setLoading(false) })
      .catch((e) => { setError(e.message); setLoading(false) })
  }, [])

  const tabs = rows.map((r) => ({ id: r.disease, name: r.name, source: r.source }))
  const current = rows.find((r) => r.disease === selected) || rows[0]
  const barData = rows.map((r) => ({
    name: r.name,
    'Local-only': pct(r.local),
    Federated: pct(r.federated),
    'Centralised (reference)': pct(r.centralised),
  }))

  return (
    <div>
      <h1 className="text-2xl font-semibold">Model performance</h1>
      <p className="mt-1 text-sm text-slate-600">
        Does collaboration help? Compare a model trained only on one hospital's data with the federated model, and with an ideal model that pools all data (shown only as a reference, which privacy rules would not allow in practice).
      </p>

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not load results: {error}</div>}
      {loading && <p className="mt-6 text-sm text-slate-500">Loading...</p>}
      {!loading && !error && !rows.length && <p className="mt-6 text-sm text-slate-500">No results yet. Run a training from the Training page.</p>}

      {!loading && !error && rows.length > 0 && (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Panel title="Accuracy by disease (%)">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Local-only" fill="#94a3b8" />
                    <Bar dataKey="Federated" fill="#0d9488" />
                    <Bar dataKey="Centralised (reference)" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Summary">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase text-slate-500">
                    <th className="py-2">Disease</th>
                    <th>Local</th>
                    <th>Federated</th>
                    <th>Gain</th>
                    <th>Gap to pooled</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.disease} className="border-b last:border-0">
                      <td className="py-2 font-medium">{r.name}<SourceBadge source={r.source} /></td>
                      <td>{pct(r.local)}%</td>
                      <td>{pct(r.federated)}%</td>
                      <td className="font-medium text-teal-700">+{(pct(r.federated) - pct(r.local)).toFixed(1)} pts</td>
                      <td className="text-slate-600">{(pct(r.centralised) - pct(r.federated)).toFixed(1)} pts</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-slate-500">
                "Gain" is how much the federated model improves on a hospital training alone. "Gap to pooled" is how much accuracy is given up by keeping the data private.
              </p>
            </Panel>
          </div>

                    {rows.some((r) => r.metrics) && (
            <div className="mt-4">
              <Panel
                title="Clinical metrics (held-out test data)"
                info="Sensitivity: the share of people who have the condition that the model finds. Specificity: the share of healthy people it correctly clears. F1 balances precision and recall. AUC measures how well the model ranks risky cases above healthy ones."
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs uppercase text-slate-500">
                        <th className="py-2">Disease</th><th>Model</th><th>Accuracy</th><th>Sensitivity</th><th>Specificity</th><th>F1</th><th>AUC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.filter((r) => r.metrics).flatMap((r) =>
                        [['Local only', r.metrics.local], ['Federated', r.metrics.federated]].map(([name, m]) => (
                          <tr key={r.disease + name} className="border-b last:border-0">
                            <td className="py-2 font-medium">
                              {name === 'Local only' && <>{r.name}<SourceBadge source={r.source} /></>}
                            </td>
                            <td>{name}</td>
                            <td>{pct(m.accuracy)}%</td>
                            <td>{pct(m.sensitivity)}%</td>
                            <td>{pct(m.specificity)}%</td>
                            <td>{pct(m.f1)}%</td>
                            <td>{pct(m.auc)}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          )}
          <h2 className="mt-6 text-sm font-semibold text-slate-700">Convergence</h2>
          <DiseaseTabs diseases={tabs} value={current.disease} onChange={setSelected} />
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <Panel title="Accuracy by round (%)">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={current.history.map((h) => ({ round: h.round, Accuracy: pct(h.accuracy) }))} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="round" tick={{ fontSize: 11 }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="Accuracy" stroke="#0d9488" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>
            <Panel title="Loss by round">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={current.history.map((h) => ({ round: h.round, Loss: h.loss }))} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="round" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="Loss" stroke="#d97706" strokeWidth={2} dot={false} />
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