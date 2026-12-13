import * as mock from './mock'

// true  = use the built-in fake data
// false = call the real backend. Set VITE_API_URL if it is not on http://localhost:8000
export const USE_MOCK = true

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function http(path, options = {}) {
  const res = await fetch(BASE_URL + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

export const getDiseases = () => (USE_MOCK ? mock.getDiseases() : http('/api/diseases'))

export const getHospitals = (disease) =>
  USE_MOCK ? mock.getHospitals(disease) : http(`/api/hospitals?disease=${disease}`)

export const getLatestRun = (disease) =>
  USE_MOCK ? mock.getLatestRun(disease) : http(`/api/training/latest?disease=${disease}`)

export const startTraining = (cfg) =>
  USE_MOCK ? mock.startTraining(cfg) : http('/api/training/start', { method: 'POST', body: JSON.stringify(cfg) })

export const getTraining = (id) => (USE_MOCK ? mock.getTraining(id) : http(`/api/training/${id}`))

export const predict = (disease, features) =>
  USE_MOCK
    ? mock.predict(disease, features)
    : http('/api/predict', { method: 'POST', body: JSON.stringify({ disease, features }) })
   export const getResults = () => (USE_MOCK ? mock.getResults() : http('/api/reports/results'))

export const getPrivacyReport = (disease) =>
  USE_MOCK ? mock.getPrivacyReport(disease) : http(`/api/reports/privacy?disease=${disease}`)

export const getSecurityReport = (disease) =>
  USE_MOCK ? mock.getSecurityReport(disease) : http(`/api/reports/security?disease=${disease}`)

export const getEfficiencyReport = (disease) =>
  USE_MOCK ? mock.getEfficiencyReport(disease) : http(`/api/reports/efficiency?disease=${disease}`) 
export const getAttackLab = (disease, epsilon) =>
  USE_MOCK ? mock.getAttackLab(disease, epsilon) : http(`/api/reports/attack?disease=${disease}${epsilon ? `&epsilon=${epsilon}` : ''}`)

export const getSecureAggDemo = () => (USE_MOCK ? mock.getSecureAggDemo() : http('/api/reports/secure-aggregation'))