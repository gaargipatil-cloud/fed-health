const KEY = 'fedhealth.runs'

export function loadRuns() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}

export function saveRun(run) {
  const runs = loadRuns()
  runs.unshift(run)
  try {
    localStorage.setItem(KEY, JSON.stringify(runs.slice(0, 20)))
  } catch {
    // storage full or blocked: ignore
  }
}

export function clearRuns() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}