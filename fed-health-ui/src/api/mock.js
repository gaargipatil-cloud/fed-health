// Simulated data so the frontend works before the backend is ready.
// These numbers are NOT real results. The interface shows a "Demo data" badge while this is used.

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

// Small deterministic random generator, so the demo looks the same every time
function rand(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
const hash = (str) => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7)

export const DISEASES = [
  {
    id: 'diabetes', name: 'Diabetes',
    features: [
      { key: 'glucose', label: 'Glucose', unit: 'mg/dL', min: 60, max: 300, default: 110 },
      { key: 'bmi', label: 'BMI', unit: 'kg/m²', min: 15, max: 50, default: 27 },
      { key: 'age', label: 'Age', unit: 'years', min: 18, max: 90, default: 45 },
      { key: 'blood_pressure', label: 'Diastolic blood pressure', unit: 'mmHg', min: 40, max: 130, default: 80 },
    ],
  },
  {
    id: 'heart_attack', name: 'Heart attack',
    features: [
      { key: 'age', label: 'Age', unit: 'years', min: 18, max: 90, default: 55 },
      { key: 'cholesterol', label: 'Cholesterol', unit: 'mg/dL', min: 100, max: 400, default: 200 },
      { key: 'resting_bp', label: 'Resting blood pressure', unit: 'mmHg', min: 80, max: 200, default: 120 },
      { key: 'max_heart_rate', label: 'Maximum heart rate', unit: 'bpm', min: 70, max: 210, default: 150 },
    ],
  },
  {
    id: 'cancer', name: 'Cancer',
    features: [
      { key: 'tumour_radius', label: 'Tumour radius', unit: 'mm', min: 5, max: 30, default: 14 },
      { key: 'tumour_texture', label: 'Tumour texture', unit: '', min: 9, max: 40, default: 19 },
      { key: 'tumour_smoothness', label: 'Tumour smoothness', unit: '', min: 0.05, max: 0.17, step: 0.01, default: 0.1 },
    ],
  },
  {
    id: 'asthma', name: 'Asthma',
    features: [
      { key: 'age', label: 'Age', unit: 'years', min: 5, max: 90, default: 30 },
      { key: 'peak_flow', label: 'Peak flow', unit: 'L/min', min: 80, max: 700, default: 400 },
      { key: 'allergy_score', label: 'Allergy score', unit: '0 to 10', min: 0, max: 10, default: 3 },
      { key: 'smoker', label: 'Smoker (0 = no, 1 = yes)', unit: '', min: 0, max: 1, default: 0 },
    ],
  },
]

// Typical accuracy levels per disease for the simulation
const BASE = {
  diabetes: { local: 0.68, fed: 0.81, central: 0.83 },
  heart_attack: { local: 0.66, fed: 0.8, central: 0.82 },
  cancer: { local: 0.74, fed: 0.9, central: 0.92 },
  asthma: { local: 0.63, fed: 0.77, central: 0.79 },
}
const NAMES = ['Hospital A', 'Hospital B', 'Hospital C', 'Hospital D', 'Hospital E', 'Hospital F']

function buildHospitals(disease) {
  const r = rand(hash(disease))
  return NAMES.map((name, i) => {
    const patients = Math.round(150 + r() * 450)
    const local = BASE[disease].local - 0.05 + r() * 0.1
    // Smaller hospitals have less data, so collaboration tends to help them more
    const gainBase = BASE[disease].fed - BASE[disease].local
    const gain = gainBase * (1.35 - patients / 700) + (r() - 0.5) * 0.02
    return {
      id: `h${i + 1}`,
      name,
      patients,
      local_accuracy: +local.toFixed(3),
      federated_accuracy: +clamp(local + Math.max(0.01, gain), 0, 0.97).toFixed(3),
      status: 'active',
    }
  })
}

function privacyAt(cfg, round) {
  const { dp, rounds } = cfg
  return {
    epsilon_spent: dp.enabled ? +((dp.epsilon * round) / rounds).toFixed(2) : null,
    attack_auc: dp.enabled ? +(0.5 + 0.12 / (1 + dp.epsilon)).toFixed(3) : 0.78,
  }
}

function buildRun(cfg) {
  const { disease, rounds, hospitals, dp, secure_agg, malicious, aggregator } = cfg
  const offline = cfg.offline || 0
  const b = BASE[disease]
  const rnd = rand(hash([disease, rounds, hospitals, dp.enabled ? dp.epsilon : 'nodp', malicious.count, aggregator, offline].join('|')))
  const defended = aggregator !== 'fedavg'

  let target = b.fed
  if (dp.enabled) target -= 0.08 / (1 + dp.epsilon)
  if (malicious.count > 0 && !defended) target -= 0.04 * malicious.count
  target -= 0.012 * offline
  target = clamp(target, 0.5, 0.97)

  const start = b.local - 0.03
  const badIds = Array.from({ length: malicious.count }, (_, i) => `h${hospitals - i}`)
  const offlineIds = Array.from({ length: offline }, (_, i) => `h${i + 1}`)
  const history = []
  for (let k = 1; k <= rounds; k++) {
    const acc = start + (target - start) * (1 - Math.exp(-k / Math.max(2, rounds / 4))) + (rnd() - 0.5) * 0.016
    const active = hospitals - (k >= 4 ? offline : 0)
    history.push({
      round: k,
      global_accuracy: +clamp(acc, 0.4, 0.99).toFixed(3),
      loss: +(0.9 * Math.exp(-k / (rounds / 3)) + 0.25 + rnd() * 0.02).toFixed(3),
      bytes_sent: Math.round(active * 51200 * (secure_agg ? 1.25 : 1)),
      seconds: +(0.8 + active * 0.15 * (dp.enabled ? 1.1 : 1) * (secure_agg ? 1.3 : 1)).toFixed(2),
      flagged_clients: defended && k >= 3 ? badIds : [],
      dropped_clients: k >= 4 ? offlineIds : [],
    })
  }
  return { history, baselines: { local_avg: b.local, centralised: b.central } }
}

const DEFAULT_CONFIG = (disease) => ({
  disease, rounds: 20, hospitals: 6,
  dp: { enabled: true, epsilon: 2.0 }, secure_agg: true,
  malicious: { count: 0, attack: 'label_flip' }, aggregator: 'fedavg',
})

const runs = {}
let counter = 0

export async function getDiseases() {
  await wait(150)
  return DISEASES
}

export async function getHospitals(disease) {
  await wait(150)
  return buildHospitals(disease)
}

export async function getLatestRun(disease) {
  await wait(200)
  const cfg = DEFAULT_CONFIG(disease)
  const full = buildRun(cfg)
  return {
    status: 'completed', round: cfg.rounds, total_rounds: cfg.rounds,
    history: full.history, baselines: full.baselines, privacy: privacyAt(cfg, cfg.rounds),
  }
}

export async function startTraining(cfg) {
  await wait(200)
  const id = `r${++counter}`
  runs[id] = { cfg, full: buildRun(cfg), startedAt: Date.now() }
  return { run_id: id }
}

export async function getTraining(id) {
  const run = runs[id]
  if (!run) throw new Error('Run not found')
  const { rounds } = run.cfg
  const round = Math.min(rounds, Math.floor((Date.now() - run.startedAt) / 700))
  return {
    status: round >= rounds ? 'completed' : 'running',
    round, total_rounds: rounds,
    history: run.full.history.slice(0, round),
    baselines: run.full.baselines,
    privacy: privacyAt(run.cfg, round),
  }
}

export async function predict(disease, features) {
  await wait(250)
  const d = DISEASES.find((x) => x.id === disease)
  let z = 0
  const contributions = d.features.map((f) => {
    const norm = (Number(features[f.key] ?? f.default) - f.min) / (f.max - f.min)
    const w = 0.5 + ((hash(disease + f.key) % 100) / 100) * 1.5
    const c = w * (norm - 0.5) * 2
    z += c
    return { key: f.key, label: f.label, effect: +c.toFixed(2) }
  })
  const risk = +(1 / (1 + Math.exp(-z))).toFixed(2)
  const label = risk < 0.33 ? 'low' : risk < 0.66 ? 'moderate' : 'high'
  return {
    risk,
    label,
    uncertain: Math.abs(risk - 0.5) < 0.1,
    contributions,
    note: 'Simulated decision support only. Not a diagnosis.',
  }
}

// ---------- Report data (simulated) ----------
function metricsFor(acc) {
  return {
    accuracy: +acc.toFixed(3),
    sensitivity: +clamp(acc + 0.03, 0, 0.99).toFixed(3),
    specificity: +clamp(acc - 0.03, 0, 0.99).toFixed(3),
    f1: +clamp(acc - 0.01, 0, 0.99).toFixed(3),
    auc: +clamp(acc + 0.07, 0, 0.99).toFixed(3),
  }
}

export async function getResults() {
  await wait(200)
  return DISEASES.map((d) => {
    const cfg = DEFAULT_CONFIG(d.id)
    const full = buildRun(cfg)
    const last = full.history[full.history.length - 1]
    return {
      disease: d.id,
      name: d.name,
      local: full.baselines.local_avg,
      federated: last.global_accuracy,
      centralised: full.baselines.centralised,
      metrics: { local: metricsFor(full.baselines.local_avg), federated: metricsFor(last.global_accuracy) },
      history: full.history.map((h) => ({ round: h.round, accuracy: h.global_accuracy, loss: h.loss })),
    }
  })
}

export async function getPrivacyReport(disease) {
  await wait(200)
  const b = BASE[disease]
  const points = [0.5, 1, 2, 4, 8].map((e) => ({
    epsilon: e,
    accuracy: +clamp(b.fed - 0.08 / (1 + e), 0.5, 0.97).toFixed(3),
    attack_auc: +(0.5 + 0.12 / (1 + e)).toFixed(3),
  }))
  return { disease, no_privacy: { accuracy: b.fed, attack_auc: 0.78 }, points }
}

export async function getSecurityReport(disease) {
  await wait(200)
  const b = BASE[disease]
  const rows = []
  for (const attackers of [0, 1, 2]) {
    for (const aggregator of ['fedavg', 'median', 'trimmed_mean']) {
      const hurt = attackers > 0 && aggregator === 'fedavg'
      rows.push({
        attackers,
        aggregator,
        accuracy: +clamp(b.fed - (hurt ? 0.04 * attackers : 0.005 * attackers), 0.4, 0.97).toFixed(3),
        detected: attackers > 0 && aggregator !== 'fedavg' ? attackers : 0,
      })
    }
  }
  const dropouts = [0, 1, 2, 3].map((k) => ({ offline: k, accuracy: +(b.fed - 0.015 * k).toFixed(3) }))
  return { disease, rows, dropouts }
}

export async function getEfficiencyReport(disease) {
  await wait(200)
  const b = BASE[disease]
  const rows = [3, 4, 5, 6, 8, 10, 15, 20].map((n) => ({
    hospitals: n,
    bytes_per_round: Math.round(n * 51200 * 1.25),
    seconds_per_round: +(0.8 + n * 0.15 * 1.3).toFixed(2),
    accuracy: +(b.local + (b.fed - b.local) * (1 - Math.exp(-n / 4))).toFixed(3),
  }))
  return { disease, rows, overhead: { plain_bytes: 6 * 51200, secure_bytes: Math.round(6 * 51200 * 1.25) } }
}
// ---------- Attack lab and secure aggregation (simulated) ----------
export async function getAttackLab(disease, epsilon) {
  await wait(150)
  const auc = epsilon ? +(0.5 + 0.12 / (1 + epsilon)).toFixed(3) : 0.78
  const d = (auc - 0.5) * 0.9 // how far apart the two groups of scores sit
  const sigma = 0.16
  const bins = Array.from({ length: 10 }, (_, i) => {
    const mid = (i + 0.5) / 10
    const pdf = (m) => Math.exp(-((mid - m) ** 2) / (2 * sigma * sigma))
    return {
      label: `${(i / 10).toFixed(1)}`,
      members: Math.round(180 * pdf(0.5 + d)),
      non_members: Math.round(180 * pdf(0.5 - d)),
    }
  })
  return { disease, epsilon: epsilon || null, auc, bins }
}

export async function getSecureAggDemo() {
  await wait(150)
  const r = rand(2024)
  const n = 4
  const dims = 6
  const round2 = (x) => Math.round(x * 100) / 100
  const updates = Array.from({ length: n }, () => Array.from({ length: dims }, () => round2((r() - 0.5) * 1.2)))
  const masks = {}
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      masks[`${i}-${j}`] = Array.from({ length: dims }, () => round2((r() - 0.5) * 8))
    }
  }
  // Each pair of hospitals shares a random mask. One adds it, the other subtracts it, so the masks cancel in the sum.
  const masked = updates.map((u, i) =>
    u.map((v, d) => {
      let x = v
      for (let j = i + 1; j < n; j++) x += masks[`${i}-${j}`][d]
      for (let j = 0; j < i; j++) x -= masks[`${j}-${i}`][d]
      return round2(x)
    })
  )
  return {
    hospitals: updates.map((u, i) => ({ id: `h${i + 1}`, name: `Hospital ${String.fromCharCode(65 + i)}`, update: u, masked: masked[i] })),
  }
}
// ---------- Data locality (simulated) ----------
export async function getLocality(disease, hospitalId) {
  await wait(150)
  const d = DISEASES.find((x) => x.id === disease)
  const r = rand(hash(disease + hospitalId))
  const hospital = buildHospitals(disease).find((h) => h.id === hospitalId)
  const rows = Array.from({ length: 5 }, (_, i) => ({
    id: `SYN-${hospitalId.toUpperCase()}-${String(i + 1).padStart(4, '0')}`,
    values: Object.fromEntries(
      d.features.map((f) => [f.key, +(f.min + r() * (f.max - f.min)).toFixed(f.step ? 2 : 0)])
    ),
    label: r() > 0.55 ? 1 : 0,
  }))
  const vector = Array.from({ length: 6 }, () => +((r() - 0.5) * 0.08).toFixed(4))
  const norm = +Math.sqrt(vector.reduce((s, v) => s + v * v, 0)).toFixed(4)
  return {
    disease,
    hospital: hospitalId,
    features: d.features.map((f) => ({ key: f.key, label: f.label })),
    rows,
    patients_total: hospital ? hospital.patients : 0,
    update: { vector, norm },
  }
}