import SourceBadge from '../components/SourceBadge'
import { useEffect, useState } from 'react'
import { predict } from '../api/client'
import useDiseases from '../hooks/useDiseases'
import DiseaseTabs from '../components/DiseaseTabs'
import Panel from '../components/Panel'

const TONE = {
  low: { bar: 'bg-teal-600', text: 'text-teal-700', name: 'Lower estimated risk' },
  moderate: { bar: 'bg-amber-500', text: 'text-amber-700', name: 'Moderate estimated risk' },
  high: { bar: 'bg-red-600', text: 'text-red-700', name: 'Higher estimated risk' },
}

export default function Clinician() {
  const { diseases, error: diseaseError } = useDiseases()
  const [disease, setDisease] = useState('diabetes')
  const [values, setValues] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const current = diseases.find((d) => d.id === disease)

  useEffect(() => {
    if (!current) return
    setValues(Object.fromEntries(current.features.map((f) => [f.key, String(f.default)])))
    setResult(null)
    setError('')
  }, [disease, diseases])

  const invalid = (f) => {
    const raw = values[f.key]
    const n = Number(raw)
    return raw === '' || raw === undefined || Number.isNaN(n) || n < f.min || n > f.max
  }
  const anyInvalid = current ? current.features.some(invalid) : true

  async function submit(e) {
    e.preventDefault()
    if (anyInvalid || busy) return
    setBusy(true)
    setError('')
    try {
      const features = Object.fromEntries(current.features.map((f) => [f.key, Number(values[f.key])]))
      setResult(await predict(disease, features))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const tone = result ? TONE[result.label] || TONE.moderate : null
  const contributions = result?.contributions || []
  const maxEffect = Math.max(0.01, ...contributions.map((c) => Math.abs(c.effect)))

  return (
    <div>
      <h1 className="text-2xl font-semibold">Clinician view {result && <SourceBadge source={result._source} />}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Enter an example patient's values to see an estimate from the shared model. It is decision support for a qualified professional and not a diagnosis.
      </p>
      <DiseaseTabs diseases={diseases} value={disease} onChange={setDisease} />

      {(error || diseaseError) && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Something went wrong: {error || diseaseError}</div>
      )}

      {current && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Patient values (example data)">
            <form onSubmit={submit} className="space-y-4">
              {current.features.map((f) => (
                <label key={f.key} className="block">
                  <span className="text-sm font-medium text-slate-700">
                    {f.label} {f.unit && <span className="font-normal text-slate-500">({f.unit})</span>}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step={f.step ?? 1}
                    min={f.min}
                    max={f.max}
                    value={values[f.key] ?? ''}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${invalid(f) ? 'border-red-400 bg-red-50' : 'border-slate-300'}`}
                  />
                  <span className={`mt-1 block text-xs ${invalid(f) ? 'text-red-700' : 'text-slate-500'}`}>
                    Enter a value between {f.min} and {f.max}
                  </span>
                </label>
              ))}
              <button type="submit" disabled={anyInvalid || busy} className="w-full rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
                {busy ? 'Calculating...' : 'Estimate risk'}
              </button>
            </form>
          </Panel>

          <Panel title="Estimate">
            {!result && <p className="py-10 text-center text-sm text-slate-500">Enter values and press Estimate risk.</p>}
            {result && (
              <div>
                {result.uncertain && (
                  <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-medium text-amber-900">
                    The model is not confident about this case. Refer to a clinician for assessment.
                  </div>
                )}
                <div className={`text-3xl font-semibold ${tone.text}`}>{Math.round(result.risk * 100)}%</div>
                <div className={`text-sm font-medium ${tone.text}`}>{tone.name}</div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
                  <div className={`h-full ${tone.bar}`} style={{ width: `${Math.round(result.risk * 100)}%` }} />
                </div>

                {contributions.length > 0 && (
                  <div className="mt-5">
                    <div className="text-sm font-semibold text-slate-700">What pushed this estimate</div>
                    {contributions.map((c) => (
                      <div key={c.key} className="mt-2 text-xs">
                        <div className="flex justify-between">
                          <span>{c.label}</span>
                          <span className={c.effect >= 0 ? 'text-red-700' : 'text-teal-700'}>
                            {c.effect >= 0 ? 'raises' : 'lowers'} the estimate
                          </span>
                        </div>
                        <div className="mt-1 flex h-2 w-full">
                          <div className="flex w-1/2 justify-end">
                            <div className="h-2 rounded-l bg-teal-600" style={{ width: c.effect < 0 ? `${(Math.abs(c.effect) / maxEffect) * 100}%` : '0%' }} />
                          </div>
                          <div className="w-px bg-slate-300" />
                          <div className="flex w-1/2">
                            <div className="h-2 rounded-r bg-red-500" style={{ width: c.effect > 0 ? `${(c.effect / maxEffect) * 100}%` : '0%' }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  {result.note} This estimate comes from a model trained on synthetic data. A qualified healthcare professional must review it, and it must not be used to make or change a clinical decision.
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}
    </div>
  )
}