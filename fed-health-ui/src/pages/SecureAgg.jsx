import SourceBadge from '../components/SourceBadge'
import { useEffect, useState } from 'react'
import { getSecureAggDemo } from '../api/client'
import Panel from '../components/Panel'

const round2 = (x) => Math.round(x * 100) / 100

function cellStyle(v) {
  const a = Math.min(1, Math.abs(v) / 4) * 0.55
  return { background: v >= 0 ? `rgba(13,148,136,${a})` : `rgba(220,38,38,${a})` }
}

export default function SecureAgg() {
  const [data, setData] = useState(null)
  const [view, setView] = useState('masked')
  const [error, setError] = useState('')

  useEffect(() => {
    getSecureAggDemo().then(setData).catch((e) => setError(e.message))
  }, [])

  let dims = []
  let shownSum = []
  let realSum = []
  let same = false
  if (data) {
    dims = data.hospitals[0].update.map((_, i) => i)
    shownSum = dims.map((d) => round2(data.hospitals.reduce((s, h) => s + h[view][d], 0)))
    realSum = dims.map((d) => round2(data.hospitals.reduce((s, h) => s + h.update[d], 0)))
    same = shownSum.every((v, i) => Math.abs(v - realSum[i]) < 0.011)
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">What the server sees <SourceBadge source={data?._source} /></h1>
      <p className="mt-1 text-sm text-slate-600">
        Each hospital sends its model update to the server. Without protection the server can read every hospital's update. With secure aggregation it only ever learns the total.
      </p>

      <div className="mt-4 inline-flex rounded-lg border border-slate-300 bg-white p-1 text-sm">
        <button onClick={() => setView('update')} className={`rounded-md px-3 py-1.5 ${view === 'update' ? 'bg-teal-700 text-white' : 'text-slate-700'}`}>
          Without secure aggregation
        </button>
        <button onClick={() => setView('masked')} className={`rounded-md px-3 py-1.5 ${view === 'masked' ? 'bg-teal-700 text-white' : 'text-slate-700'}`}>
          With secure aggregation
        </button>
      </div>

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Could not load the example: {error}</div>}
      {!data && !error && <p className="mt-6 text-sm text-slate-500">Loading...</p>}

      {data && (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Panel title={view === 'update' ? 'Updates as the server would see them (readable)' : 'Updates as the server sees them (masked)'}
              info="Each hospital adds random numbers (masks) agreed with other hospitals. The masks cancel when everything is added up, so the total is unchanged but no single row means anything.">
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-1 text-sm">
                  <thead>
                    <tr className="text-xs uppercase text-slate-500">
                      <th className="text-left">Hospital</th>
                      {dims.map((d) => <th key={d}>v{d + 1}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {data.hospitals.map((h) => (
                      <tr key={h.id}>
                        <td className="pr-2 font-medium">{h.name}</td>
                        {h[view].map((v, d) => (
                          <td key={d} className="rounded text-center tabular-nums" style={cellStyle(v)}>{v.toFixed(2)}</td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <td className="pr-2 pt-2 font-semibold">Sum</td>
                      {shownSum.map((v, d) => (
                        <td key={d} className="pt-2 text-center font-semibold tabular-nums">{v.toFixed(2)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="pr-2 text-xs text-slate-500">True sum</td>
                      {realSum.map((v, d) => (
                        <td key={d} className="text-center text-xs tabular-nums text-slate-500">{v.toFixed(2)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className={`mt-3 text-sm font-medium ${same ? 'text-teal-700' : 'text-red-700'}`}>
                {same ? 'The sum is identical, even though individual rows are hidden.' : 'The sums differ.'}
              </p>
            </Panel>
          </div>

          <Panel title="What is happening">
            <ol className="list-decimal space-y-2 pl-4 text-sm text-slate-600">
              <li>Every pair of hospitals agrees on a random mask.</li>
              <li>One hospital adds the mask to its update and the other subtracts it.</li>
              <li>The server adds up the masked updates. The masks cancel, leaving the true total.</li>
              <li>The server never sees one hospital's real update on its own.</li>
            </ol>
            <p className="mt-3 text-xs text-slate-500">
              This is a small illustration with 6 numbers per hospital. Real model updates have thousands of numbers.
            </p>
          </Panel>
        </div>
      )}
    </div>
  )
}