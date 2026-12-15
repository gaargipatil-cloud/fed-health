import SourceBadge from '../components/SourceBadge'
import EventLog from '../components/EventLog'
import { useEffect, useRef, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts'
import { getDiseases, startTraining, getTraining } from '../api/client'
import { saveRun } from '../utils/runStore'
import StatCard from '../components/StatCard'
import Panel from '../components/Panel'
import Network from '../components/Network'

const pct = (x) => Math.round(x * 1000) / 10
const AGG_NAMES = { fedavg: 'FedAvg', median: 'Coordinate median', trimmed_mean: 'Trimmed mean' }

const DEFAULTS = {
  disease: 'diabetes', rounds: 20, hospitals: 6,
  dpEnabled: true, epsilon: 2, secureAgg: true,
  maliciousCount: 0, attack: 'label_flip', offline: 0, aggregator: 'fedavg',
}

const PRESETS = [
  { name: 'Normal', text: 'Six hospitals, moderate privacy, no problems',
    values: { hospitals: 6, rounds: 20, dpEnabled: true, epsilon: 2, secureAgg: true, maliciousCount: 0, offline: 0, aggregator: 'fedavg' } },
  { name: 'Attack, no defence', text: 'Two hospitals send bad updates and a plain average is used',
    values: { hospitals: 6, rounds: 20, dpEnabled: true, epsilon: 2, secureAgg: true, maliciousCount: 2, offline: 0, aggregator: 'fedavg' } },
  { name: 'Attack, defended', text: 'The same attack, but a robust method is used',
    values: { hospitals: 6, rounds: 20, dpEnabled: true, epsilon: 2, secureAgg: true, maliciousCount: 2, offline: 0, aggregator: 'median' } },
  { name: 'Strict privacy', text: 'Very little leakage allowed, at some cost in accuracy',
    values: { hospitals: 6, rounds: 20, dpEnabled: true, epsilon: 0.5, secureAgg: true, maliciousCount: 0, offline: 0, aggregator: 'fedavg' } },
  { name: 'Hospital offline', text: 'Two hospitals drop out after round 3',
    values: { hospitals: 6, rounds: 20, dpEnabled: true, epsilon: 2, secureAgg: true, maliciousCount: 0, offline: 2, aggregator: 'fedavg' } },
]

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

function buildRecord(state, cfg, diseaseName) {
  const h = state.history
  const last = h[h.length - 1]
  const label =
    `${diseaseName}, ${cfg.hospitals} hospitals, ${cfg.dpEnabled ? 'epsilon ' + cfg.epsilon : 'no privacy noise'}, ` +
    `${cfg.maliciousCount} attackers, ${AGG_NAMES[cfg.aggregator]}${cfg.offline ? ', ' + cfg.offline + ' offline' : ''}`
  return {
    id: String(Date.now()),
    savedAt: new Date().toISOString(),
    label,
    cfg,
    diseaseName,
    final: {
      accuracy: last.global_accuracy,
      local: state.baselines.local_avg,
      centralised: state.baselines.centralised,
      epsilon_spent: state.privacy.epsilon_spent,
      attack_auc: state.privacy.attack_auc,
      megabytes: h.reduce((s, x) => s + x.bytes_sent, 0) / 1048576,
      seconds: h.reduce((s, x) => s + x.seconds, 0),
      flagged: (last.flagged_clients || []).length,
      dropped: (last.dropped_clients || []).length,
    },
  }
}

export default function Training() {
  const [diseases, setDiseases] = useState([])
  const [form, setForm] = useState(DEFAULTS)
  const [run, setRun] = useState(null)
  const [runCfg, setRunCfg] = useState(null)
  const [replay, setReplay] = useState(null)
  const [running, setRunning] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const timer = useRef(null)

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    getDiseases().then(setDiseases).catch((e) => setError(e.message))
    return () => clearInterval(timer.current)
  }, [])

  // Attackers plus offline hospitals must leave at least one honest, active hospital
  useEffect(() => {
    const maxTotal = Math.max(0, form.hospitals - 1)
    if (form.maliciousCount + form.offline > maxTotal) {
      setForm((f) => {
        const offline = Math.min(f.offline, maxTotal)
        return { ...f, offline, maliciousCount: Math.min(f.maliciousCount, Math.max(0, maxTotal - offline)) }
      })
    }
  }, [form.hospitals, form.maliciousCount, form.offline])

  async function start() {
    setError('')
    setRun(null)
    setReplay(null)
    setSaved(false)
    setRunning(true)
    clearInterval(timer.current)
    const snapshot = { ...form }
    const diseaseName = diseases.find((d) => d.id === snapshot.disease)?.name || snapshot.disease
    setRunCfg(snapshot)
    try {
      const { run_id } = await startTraining({
        disease: snapshot.disease,
        rounds: snapshot.rounds,
        hospitals: snapshot.hospitals,
        dp: { enabled: snapshot.dpEnabled, epsilon: snapshot.epsilon },
        secure_agg: snapshot.secureAgg,
        malicious: { count: snapshot.maliciousCount, attack: snapshot.attack },
        offline: snapshot.offline,
        aggregator: snapshot.aggregator,
      })
      timer.current = setInterval(async () => {
        try {
          const state = await getTraining(run_id)
          setRun(state)
          if (state.status !== 'running') {
            clearInterval(timer.current)
            setRunning(false)
            if (state.status === 'completed' && state.history.length) {
              saveRun(buildRecord(state, snapshot, diseaseName))
              setSaved(true)
            }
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

  const total = run ? run.history.length : 0
  const viewRound = run ? Math.min(replay ?? total, total) : 0
  const point = run && viewRound >= 1 ? run.history[viewRound - 1] : null
  const replaying = replay !== null && replay < total

  const nodes = runCfg
    ? Array.from({ length: runCfg.hospitals }, (_, i) => {
        const id = `h${i + 1}`
        const status = point?.dropped_clients?.includes(id) ? 'dropped' : point?.flagged_clients?.includes(id) ? 'flagged' : 'active'
        return { id, status }
      })
    : []

  const chartData = run
    ? run.history.map((h) => ({
        round: h.round,
        'Federated model': pct(h.global_accuracy),
        'Local-only average': pct(run.baselines.local_avg),
      }))
    : []

    let epsilonShown = 'Not applied'
  if (run && runCfg?.dpEnabled) {
    epsilonShown = replaying
      ? `ε ${((runCfg.epsilon * viewRound) / run.total_rounds).toFixed(2)}`
      : `ε ${run.privacy.epsilon_spent}`
  }
  const flaggedNow = point?.flagged_clients?.length || 0
  const droppedNow = point?.dropped_clients?.length || 0

  return (
    <div>
      <h1 className="text-2xl font-semibold">Training control {run && <SourceBadge source={run._source} />}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Pick a scenario or set the controls yourself, then run a simulated federated training. When it finishes, the run is saved so you can compare it with others.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.name}
            title={p.text}
            disabled={running}
            onClick={() => setForm((f) => ({ ...f, ...p.values }))}
            className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-teal-600 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {p.name}
          </button>
        ))}
        <span className="self-center text-xs text-slate-500">Scenario presets. Hover for details.</span>
      </div>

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
                <input type="range" min="0" max={Math.max(0, form.hospitals - 1 - form.offline)} className="w-full accent-teal-700" value={form.maliciousCount} onChange={(e) => set('maliciousCount', Number(e.target.value))} disabled={running} />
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
              <Field label={`Hospitals going offline: ${form.offline}`} hint="They drop out after round 3">
                <input type="range" min="0" max={Math.max(0, form.hospitals - 1 - form.maliciousCount)} className="w-full accent-teal-700" value={form.offline} onChange={(e) => set('offline', Number(e.target.value))} disabled={running} />
              </Field>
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
              No run yet. Choose a scenario or settings, then press Start training.
            </div>
          )}
          {run && !point && !error && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Starting the run... the first round will appear in a moment.
            </div>
          )}
          {run && point && (
            <>
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-600">
                  <span>{run.status === 'running' ? 'Training in progress' : 'Training complete'}{saved ? ' (saved to Compare runs)' : ''}</span>
                  <span>Round {run.round} of {run.total_rounds}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full bg-teal-600 transition-all" style={{ width: `${(run.round / run.total_rounds) * 100}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label={`Accuracy, round ${viewRound}`} value={`${pct(point.global_accuracy)}%`} tone="good"
                  info="Share of correct predictions on held-out test data that no hospital trained on." />
                <StatCard label="Local-only average" value={`${pct(run.baselines.local_avg)}%`}
                  info="Average accuracy when each hospital trains alone on only its own data." />
                <StatCard label="Privacy budget used" value={epsilonShown} hint={runCfg.dpEnabled ? `of ε ${runCfg.epsilon.toFixed(1)}` : 'Differential privacy is off'}
                  info="Epsilon measures how much one patient's record can change what the model learns. Smaller means more private." />
                <StatCard label="Flagged / offline" value={`${flaggedNow} / ${droppedNow}`}
                  hint={flaggedNow ? point.flagged_clients.join(', ').toUpperCase() + ' flagged' : runCfg.maliciousCount ? 'No attacker flagged yet' : 'No attack simulated'}
                  tone={flaggedNow ? 'warn' : 'default'}
                  info="Flagged means the server judged a hospital's update to be an outlier and limited its influence. Offline hospitals stopped sending updates." />
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <Panel title={`Network at round ${viewRound}`}>
                  <Network hospitals={nodes} />
                  <div className="flex gap-3 text-xs text-slate-600">
                    <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-teal-600" />Active</span>
                    <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-600" />Flagged</span>
                    <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-400" />Offline</span>
                  </div>
                </Panel>
                <div className="lg:col-span-2">
                  <Panel title="Accuracy by training round (%)">
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="round" tick={{ fontSize: 11 }} />
                          <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 12 }} />
                          <ReferenceLine x={viewRound} stroke="#0f172a" strokeDasharray="3 3" />
                          <Line type="monotone" dataKey="Federated model" stroke="#0d9488" strokeWidth={2} dot={false} isAnimationActive={false} />
                          <Line type="monotone" dataKey="Local-only average" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={false} isAnimationActive={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Panel>
                </div>
              </div>

              <Panel title="Replay" note="Drag to move back through the rounds. The network, flagged hospitals and numbers change with it.">
                <div className="flex items-center gap-3">
                  <input type="range" min="1" max={total} value={viewRound} className="flex-1 accent-teal-700"
                    aria-label="Replay round" onChange={(e) => setReplay(Number(e.target.value))} />
                  <span className="w-20 text-sm text-slate-600">Round {viewRound}</span>
                  <button onClick={() => setReplay(null)} disabled={!replaying} className="rounded-lg border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-40">
                    Latest
                  </button>
                </div>
              </Panel>
                            <EventLog history={run.history.slice(0, viewRound)} hospitals={runCfg.hospitals} />
            </>
          )}
        </section>
      </div>
    </div>
  )
}