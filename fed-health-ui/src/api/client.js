import * as mock from './mock'

// 'mock'   = everything is simulated in the browser
// 'hybrid' = real backend for the diseases it serves, simulated for the rest
// 'live'   = real backend only
export const MODE = import.meta.env.VITE_MODE || 'mock'
export const USE_MOCK = MODE === 'mock'
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const liveDiseases = new Set() // diseases the backend really serves

async function http(path, options = {}) {
  const res = await fetch(BASE_URL + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

// Every result is labelled with where it came from
function tag(data, source) {
  if (Array.isArray(data)) {
    data._source = source
    return data
  }
  return { ...data, _source: source }
}

// Use the backend when it serves this disease. If a live call fails in hybrid mode,
// fall back to simulated data and label it as simulated.
async function route(disease, liveFn, mockFn) {
  if (MODE === 'mock' || (MODE === 'hybrid' && !liveDiseases.has(disease))) {
    return tag(await mockFn(), 'mock')
  }
  if (MODE === 'live') return tag(await liveFn(), 'live')
  try {
    return tag(await liveFn(), 'live')
  } catch {
    return tag(await mockFn(), 'mock')
  }
}

export async function getDiseases() {
  if (MODE === 'mock') return (await mock.getDiseases()).map((d) => ({ ...d, source: 'mock' }))

  let live = []
  try {
    live = await http('/api/diseases')
  } catch (e) {
    if (MODE === 'live') throw e
  }
  liveDiseases.clear()
  live.forEach((d) => liveDiseases.add(d.id))
  if (MODE === 'live') return live.map((d) => ({ ...d, source: 'live' }))

  const merged = (await mock.getDiseases()).map((d) => {
    const real = live.find((l) => l.id === d.id)
    return real ? { ...real, source: 'live' } : { ...d, source: 'mock' }
  })
  live.forEach((l) => {
    if (!merged.find((m) => m.id === l.id)) merged.push({ ...l, source: 'live' })
  })
  return merged
}

export const getHospitals = (disease) =>
  route(disease, () => http(`/api/hospitals?disease=${disease}`), () => mock.getHospitals(disease))

export const getLatestRun = (disease) =>
  route(disease, () => http(`/api/training/latest?disease=${disease}`), () => mock.getLatestRun(disease))

export function startTraining(cfg) {
  const asMock = async () => ({ run_id: 'mock-' + (await mock.startTraining(cfg)).run_id })
  return route(cfg.disease, () => http('/api/training/start', { method: 'POST', body: JSON.stringify(cfg) }), asMock)
}

export function getTraining(id) {
  if (id.startsWith('mock-')) return mock.getTraining(id.slice(5)).then((d) => tag(d, 'mock'))
  return http(`/api/training/${id}`).then((d) => tag(d, 'live'))
}

const REAL_MODEL_DISEASES = new Set([
  'cancer_risk',
  'diabetes_risk',
  'cardiovascular_risk',
  'asthma_control',
])

export const predict = async (disease, features) => {
  if (REAL_MODEL_DISEASES.has(disease)) {
    return tag(
      await http('/predict', {
        method: 'POST',
        body: JSON.stringify({ disease, features }),
      }),
      'live'
    )
  }

  return route(
    disease,
    () => http('/api/predict', {
      method: 'POST',
      body: JSON.stringify({ disease, features }),
    }),
    () => mock.predict(disease, features)
  )
}

export const getPrivacyReport = (disease) =>
  route(disease, () => http(`/api/reports/privacy?disease=${disease}`), () => mock.getPrivacyReport(disease))

export const getSecurityReport = (disease) =>
  route(disease, () => http(`/api/reports/security?disease=${disease}`), () => mock.getSecurityReport(disease))

export const getEfficiencyReport = (disease) =>
  route(disease, () => http(`/api/reports/efficiency?disease=${disease}`), () => mock.getEfficiencyReport(disease))

export const getAttackLab = (disease, epsilon) =>
  route(
    disease,
    () => http(`/api/reports/attack?disease=${disease}${epsilon ? `&epsilon=${epsilon}` : ''}`),
    () => mock.getAttackLab(disease, epsilon)
  )

export const getLocality = (disease, hospital) =>
  route(
    disease,
    () => http(`/api/reports/locality?disease=${disease}&hospital=${hospital}`),
    () => mock.getLocality(disease, hospital)
  )

export async function getResults() {
  if (MODE === 'mock') return (await mock.getResults()).map((r) => ({ ...r, source: 'mock' }))

  let live = []
  try {
    live = (await http('/api/reports/results')).map((r) => ({ ...r, source: 'live' }))
  } catch (e) {
    if (MODE === 'live') throw e
  }
  if (MODE === 'live') return live

  const simulated = (await mock.getResults())
    .filter((r) => !live.find((l) => l.disease === r.disease))
    .map((r) => ({ ...r, source: 'mock' }))
  return [...live, ...simulated]
}

// An illustration of masking, always labelled as simulated unless the backend provides one
export async function getSecureAggDemo() {
  if (MODE === 'live') {
    try {
      return tag(await http('/api/reports/secure-aggregation'), 'live')
    } catch {
      // fall through to the illustration
    }
  }
  return tag(await mock.getSecureAggDemo(), 'mock')
}
