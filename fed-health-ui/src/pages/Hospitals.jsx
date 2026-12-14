import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getHospitals } from '../api/client'
import useDiseases from '../hooks/useDiseases'
import DiseaseTabs from '../components/DiseaseTabs'
import Panel from '../components/Panel'
import SourceBadge from '../components/SourceBadge'

const pct = (x) => Math.round(x * 1000) / 10

export default function Hospitals() {
  const { diseases } = useDiseases()
  const [disease, setDisease] = useState('diabetes')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setRows(null)
    setError('')
    getHospitals(disease)
      .then((r) => { if (!cancelled) setRows(r) })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [disease])

  const withGain = rows ? rows.map((h) => ({ ...h, gain: pct(h.federated_accuracy) - pct(h.local_accuracy) })) : []
  const best = withGain.length ? withGain.reduce((a, b) => (b.gain > a.gain ? b : a)) : null
  const chartData = withGain.map((h) => ({
    name: h.name.replace('Hospital ', 'H '),
    'Training alone': pct(h.local_accuracy),
    'After collaborating': pct(h.federated_accuracy),
  }))

  return (
    <div>
      <h1 className="text-2xl font-semibold">Who benefits from collaborating? <SourceBadge source={rows?._source} /> </h1>
      <p className="mt-1 text-sm text-slate-600">
        Each hospital's accuracy when it trains alone, and after joining the federated model. No patient records are exchanged.
      </p>
      <DiseaseTabs diseases={diseases} value={disease} onChange={setDisease} />

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not load hospitals: {error}</div>}
      {!rows && !error && <p className="mt-6 text-sm text-slate-500">Loading...</p>}

      {rows && best && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Accuracy per hospital (%)" info="Both numbers are measured on the same held-out test data. The collaborating model uses the shared federated model.">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Training alone" fill="#94a3b8" />
                  <Bar dataKey="After collaborating" fill="#0d9488" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Details" note={`Largest gain: ${best.name}, +${best.gain.toFixed(1)} points with ${best.patients} patients.`}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-slate-500">
                  <th className="py-2">Hospital</th><th>Patients</th><th>Alone</th><th>Together</th><th>Gain</th>
                </tr>
              </thead>
              <tbody>
                {withGain.map((h) => (
                  <tr key={h.id} className="border-b last:border-0">
                    <td className="py-2 font-medium">{h.name}</td>
                    <td>{h.patients}</td>
                    <td>{pct(h.local_accuracy)}%</td>
                    <td>{pct(h.federated_accuracy)}%</td>
                    <td className="font-medium text-teal-700">+{h.gain.toFixed(1)} pts</td>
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