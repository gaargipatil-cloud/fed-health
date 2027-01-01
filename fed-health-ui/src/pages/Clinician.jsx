import { useEffect, useState } from 'react'
import SourceBadge from '../components/SourceBadge'
import { predict } from '../api/client'
import DiseaseTabs from '../components/DiseaseTabs'
import Panel from '../components/Panel'
import REAL_DISEASES from '../api/realDiseases'

const TONE = {
  low: { bar: 'bg-teal-600', text: 'text-teal-700', name: 'Lower estimated risk' },
  moderate: { bar: 'bg-amber-500', text: 'text-amber-700', name: 'Moderate estimated risk' },
  high: { bar: 'bg-red-600', text: 'text-red-700', name: 'Higher estimated risk' },
}

export default function Clinician() {
  const [disease, setDisease] = useState('diabetes_risk')
  const [values, setValues] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const current = REAL_DISEASES.find((d) => d.id === disease)

  useEffect(() => {
    if (!current) return
    setValues(Object.fromEntries(
      current.features.map((f) => [f.key, String(f.default)])
    ))
    setResult(null)
    setError('')
  }, [disease])

  const invalid = (f) => {
    const raw = values[f.key]

    if (f.type === 'select') {
      return !f.options.includes(raw)
    }

    const n = Number(raw)
    return raw === '' || raw === undefined ||
      !Number.isFinite(n) || n < f.min || n > f.max
  }

  const anyInvalid = current ? current.features.some(invalid) : true

  async function submit(e) {
    e.preventDefault()
    if (anyInvalid || busy) return

    setBusy(true)
    setError('')

    try {
      const features = Object.fromEntries(
        current.features.map((f) => [
          f.key,
          f.type === 'select' ? values[f.key] : Number(values[f.key]),
        ])
      )

      setResult(await predict(disease, features))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const tone = result ? { bar: 'bg-slate-600', text: 'text-slate-800', name: 'Experimental model score (0�1 scale; not calibrated)' } : null
  const contributions = result?.contributions || []
  const maxEffect = Math.max(0.01, ...contributions.map((c) => Math.abs(c.effect)))

  return (
    <div>
      <h1 className="text-2xl font-semibold">
        Clinician view {result && <SourceBadge source={result._source} />}
      </h1>

      <p className="mt-1 text-sm text-slate-600">
        Enter example patient values to obtain an experimental model estimate.
        This prototype is not a medical diagnosis or a substitute for professional assessment.
      </p>

      <DiseaseTabs diseases={REAL_DISEASES} value={disease} onChange={setDisease} />

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Something went wrong: {error}
        </div>
      )}

      {current && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Patient values (example data)">
            <form onSubmit={submit} className="space-y-4">
              {current.features.map((f) => (
                <label key={f.key} className="block">
                  <span className="text-sm font-medium text-slate-700">
                    {f.label}
                    {f.unit && (
                      <span className="font-normal text-slate-500"> ({f.unit})</span>
                    )}
                  </span>

                  {f.type === 'select' ? (
                    <select
                      value={values[f.key] ?? ''}
                      onChange={(e) => setValues((v) => ({
                        ...v,
                        [f.key]: e.target.value,
                      }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {f.options.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      inputMode="decimal"
                      step={f.step ?? 1}
                      min={f.min}
                      max={f.max}
                      value={values[f.key] ?? ''}
                      onChange={(e) => setValues((v) => ({
                        ...v,
                        [f.key]: e.target.value,
                      }))}
                      className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${
                        invalid(f) ? 'border-red-400 bg-red-50' : 'border-slate-300'
                      }`}
                    />
                  )}

                  {f.type !== 'select' && (
                    <span className={`mt-1 block text-xs ${
                      invalid(f) ? 'text-red-700' : 'text-slate-500'
                    }`}>
                      Enter a value between {f.min} and {f.max}
                    </span>
                  )}
                </label>
              ))}

              <button
                type="submit"
                disabled={anyInvalid || busy}
                className="w-full rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? 'Calculating...' : 'Estimate risk'}
              </button>
            </form>
          </Panel>

          <Panel title="Estimate">
            {!result && (
              <p className="py-10 text-center text-sm text-slate-500">
                Enter values and press Estimate risk.
              </p>
            )}

            {result && (
              <div>
                {result.uncertain && (
                  <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-medium text-amber-900">
                    The model is not confident about this case. Refer for professional assessment.
                  </div>
                )}

                <div className={`text-3xl font-semibold ${tone.text}`}>
                  {Number(result.experimental_risk_score).toFixed(3)}
                </div>

                <div className={`text-sm font-medium ${tone.text}`}>
                  {tone.name}
                </div>


                <div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  {result.warning || 'Experimental output from a model trained on synthetic data.'} This model uses synthetic data. Its output is experimental
                  and must not be used for diagnosis or clinical decisions.
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}
    </div>
  )
}
