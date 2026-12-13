import { useEffect, useRef, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getDiseases, startTraining, getTraining } from '../api/client'
import StatCard from '../components/StatCard'

const pct = (x) => Math.round(x * 1000) / 10

const DEFAULTS = {
  disease: 'diabetes',
  rounds: 20,
  hospitals: 6,
  dpEnabled: true,
  epsilon: 2,
  secureAgg: true,
  maliciousCount: 0,
  attack: 'label_flip',
  aggregator: 'fedavg',
}

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-700" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="text-sm font-medium text-slate-700">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  )
}

export default function Training() {
  const [diseases, setDiseases] = useState([])
  const [form, setForm] = useState(DEFAULTS)
  const [run, setRun] = useState(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const timer = useRef(null)

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    getDiseases().then(setDiseases).catch((e) => setError(e.message))
    return () => clearInterval(timer.current) // stop polling when leaving the page
  }, [])

  // Keep the number of malicious clients below the number of hospitals
  useEffect(() => {
    if (form.maliciousCount >= form.hospitals) set('maliciousCount', Math.max(0, form.hospitals - 1))
  }, [form.hospitals])

  async function start() {
    setError('')
    setRun(null)
    setRunning(true)
    clearInterval(timer.current)
    try {
      const { run_id } = await startTraining({
        disease: form.disease,
        rounds: form.rounds,
        hospitals: form.hospitals,
        dp: { enabled: form.dpEnabled, epsilon: form.epsilon },
        secure_agg: form.secureAgg,
        malicious: { count: form.maliciousCount, attack: form.attack },
        aggregator: form.aggregator,
      })
      timer.current = setInterval(async () => {
        try {
          const state = await getTraining(run_id)
          setRun(state)
          if (state.status !== 'running') {
            clearInterval(timer.current)
            setRunning(false)
          }
        } catch (e) {
          clearInterval(timer.current)
          setRunning(false)
          setError(e.message)
        }
      }, 1000)
    } catch (e) {
      setRunning(false)
      setError(e.message)
    }
  }

  function stop() {
    clearInterval(timer.current)
    setRunning(false)
  }

  const last = run && run.history.length ? run.history[run.history.length - 1] : null
  const chartData = run
    ? run.history.map((h) => ({
        round: h.round,
        'Federated model': pct(h.global_accuracy),
        'Local-only average': pct(run.baselines.local_avg),
      }))
    : []
  const flagged = last ? last.flagged_clients || [] : []

  return (
    <div>
      <h1 className="text-2xl font-semibold">Training control</h1>
      <p className="mt-1 text-sm text-slate-600">
        Choose a disease and the protections to apply, then start a simulated federated training run.
      </p>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-1">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Settings</h2>
          <div className="space-y-4">
            <Field label="Disease">
              <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={form.disease} onChange={(e) => set('disease', e.target.value)} disabled={running}>
                {diseases.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>

            <Field label={`Training rounds: ${form.rounds}`}>
              <input type="range" min="5" max="50" step="5" className="w-full accent-teal-700" value={form.rounds} onChange={(e) => set('rounds', Number(e.target.value))} disabled={running} />
            </Field>

            <Field label={`Hospitals: ${form.hospitals}`} hint="Between 3 and 6 simulated institutions">
              <input type="range" min="3" max="6" className="w-full accent-teal-700" value={form.hospitals} onChange={(e) => set('hospitals', Number(e.target.value))} disabled={running} />
            </Field>

            <Field label="Aggregation method">
              <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={form.aggregator} onChange={(e) => set('aggregator', e.target.value)} disabled={running}>
                <option value="fedavg">FedAvg (standard average)</option>
                <option value="median">Coordinate median (robust)</option>
                <option value="trimmed_mean">Trimmed mean (robust)</option>
              </select>
            </Field>

            <div className="space-y-3 rounded-lg bg-slate-50 p-3">
              <Toggle label="Differential privacy" hint="Adds calibrated noise to each hospital's update" checked={form.dpEnabled} onChange={(v) => set('dpEnabled', v)} />
              {form.dpEnabled && (
                <Field label={`Privacy budget (epsilon): ${form.epsilon.toFixed(1)}`} hint="Lower epsilon means stronger privacy and usually lower accuracy">
                  <input type="range" min="0.5" max="10" step="0.5" className="w-full accent-teal-700" value={form.epsilon} onChange={(e) => set('epsilon', Number(e.target.value))} disabled={running} />
                </Field>
              )}
              <Toggle label="Secure aggregation" hint="The server only sees the combined update, not individual ones" checked={form.secureAgg} onChange={(v) => set('secureAgg', v)} />
            </div>

            <div className="space-y-3 rounded-lg bg-slate-50 p-3">
              <Field label={`Malicious hospitals: ${form.maliciousCount}`} hint="Simulated clients that send bad updates">
                <input type="range" min="0" max={Math.max(0, form.hospitals - 1)} className="w-full accent-teal-700" value={form.maliciousCount} onChange={(e) => set('maliciousCount', Number(e.target.value))} disabled={running} />
              </Field>
              {form.maliciousCount > 0 && (
                <Field label="Attack type">
                  <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={form.attack} onChange={(e) => set('attack', e.target.value)} disabled={running}>
                    <option value="label_flip">Label flipping</option>
                    <option value="noise">Random noise</option>
                    <option value="scaling">Scaled updates</option>
                  </select>
                </Field>
              )}
            </div>

            <div className="flex gap-2">
              <button onClick={start} disabled={running || !diseases.length} className="flex-1 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
                {running ? 'Training...' : 'Start training'}
              </button>
              {running && (
                <button onClick={stop} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Stop</button>
              )}
            </div>
          </div>
        </section>

        <section className="space-y-4 lg:col-span-2">
          {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">Something went wrong: {error}</div>}

          {!run && !error && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No run yet. Choose settings on the left and press Start training.
            </div>
          )}

          {run && (
            <>
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-600">
                  <span>{run.status === 'running' ? 'Training in progress' : 'Training complete'}</span>
                  <span>Round {run.round} of {run.total_rounds}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full bg-teal-600 transition-all" style={{ width: `${(run.round / run.total_rounds) * 100}%` }} />
                </div>
              </div>

              {last && (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <StatCard label="Federated accuracy" value={`${pct(last.global_accuracy)}%`} tone="good" />
                  <StatCard label="Local-only average" value={`${pct(run.baselines.local_avg)}%`} />
                  <StatCard
                    label="Privacy budget used"
                    value={run.privacy.epsilon_spent == null ? 'Not applied' : `ε ${run.privacy.epsilon_spent}`}
                    hint={form.dpEnabled ? `of ε ${form.epsilon.toFixed(1)}` : 'Differential privacy is off'}
                  />
                  <StatCard
                    label="Flagged clients"
                    value={flagged.length}
                    hint={flagged.length ? flagged.join(', ').toUpperCase() : form.maliciousCount ? 'None detected yet' : 'No attack simulated'}
                    tone={flagged.length ? 'warn' : 'default'}
                  />
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="mb-2 text-sm font-semibold text-slate-700">Accuracy by training round (%)</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="round" tick={{ fontSize: 11 }} />
                      <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line type="monotone" dataKey="Federated model" stroke="#0d9488" strokeWidth={2} dot={false} isAnimationActive={false} />
                      <Line type="monotone" dataKey="Local-only average" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}