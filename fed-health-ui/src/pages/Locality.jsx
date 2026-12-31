import { useEffect, useState } from 'react'
import { getHospitals, getLocality } from '../api/client'
import useDiseases from '../hooks/useDiseases'
import DiseaseTabs from '../components/DiseaseTabs'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'
import SourceBadge from '../components/SourceBadge'

export default function Locality() {
  const { diseases } = useDiseases()
  const [disease, setDisease] = useState('diabetes')
  const [hospitals, setHospitals] = useState([])
  const [hospital, setHospital] = useState('h1')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getHospitals(disease)
      .then((h) => {
        if (cancelled) return
        setHospitals(h)
        setHospital(h[0]?.id || 'h1')
      })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [disease])

  useEffect(() => {
    let cancelled = false
    setData(null)
    setError('')
    getLocality(disease, hospital)
      .then((d) => { if (!cancelled) setData(d) })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [disease, hospital])

  return (
    <div>
      <h1 className="text-2xl font-semibold">Data locality <SourceBadge source={data?._source} /></h1>
      <p className="mt-1 text-sm text-slate-600">
        Patient rows stay inside the hospital. Only a vector of numbers describing how the model changed leaves it. These rows are synthetic.
      </p>
      <DiseaseTabs diseases={diseases} value={disease} onChange={setDisease} />

      <div className="mt-4">
        <label className="text-sm font-medium text-slate-700">
          Hospital{' '}
          <select
            className="ml-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            value={hospital}
            onChange={(e) => setHospital(e.target.value)}
          >
            {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </label>
      </div>

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not load this view: {error}</div>}
      {!data && !error && <p className="mt-6 text-sm text-slate-500">Loading...</p>}

      {data && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Raw records shared" value="0" tone="good" hint="Nothing leaves the hospital" />
            <StatCard label="Records held here" value={data.patients_total} hint="Synthetic patients" />
            <StatCard label="Numbers sent" value={data.update.vector.length} hint="Model update only" />
            <StatCard label="Update size (norm)" value={data.update.norm} info="The length of the update vector. A very large value can mean a faulty or malicious update." />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Panel title="Stays inside the hospital (first 5 rows)">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase text-slate-500">
                      <th className="py-2">Record</th>
                      {data.features.map((f) => <th key={f.key}>{f.label}</th>)}
                      <th>Label</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((row) => (
                      <tr key={row.id} className="border-b last:border-0">
                        <td className="py-2 font-mono text-xs">{row.id}</td>
                        {data.features.map((f) => <td key={f.key}>{row.values[f.key]}</td>)}
                        <td>{row.label}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel title="Leaves the hospital (sent to the server)">
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-teal-200">
{`update_vector = [${data.update.vector.join(', ')}]
norm          = ${data.update.norm}`}
              </pre>
              <p className="mt-2 text-xs text-slate-500">
                These numbers describe how this hospital's model should change. They are not patient values. They can still leak some information, which is why the Privacy and Attack lab pages measure it.
              </p>
            </Panel>
          </div>

          <Panel title="Pooling data compared with federated learning">
            <table className="mt-1 w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-slate-500">
                  <th className="py-2">Question</th><th>Pooling all data centrally</th><th>Federated learning</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b"><td className="py-2 font-medium">What is sent out?</td><td>Patient records</td><td>Model updates only</td></tr>
                <tr className="border-b"><td className="py-2 font-medium">What does one breach expose?</td><td>Every pooled record</td><td>Aggregated model numbers, plus possible leakage from updates</td></tr>
                <tr><td className="py-2 font-medium">What is the catch?</td><td>Legal and privacy barriers</td><td>Some accuracy and extra communication, and updates need protecting</td></tr>
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </div>
  )
}