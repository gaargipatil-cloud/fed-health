import Panel from './Panel'

const label = (id) => id.toUpperCase()
const kb = (b) => Math.round(b / 1024)
const DOT = { teal: 'bg-teal-500', amber: 'bg-amber-500', slate: 'bg-slate-400' }

// Built from the run's own per-round data, so it matches whatever the backend reports
export function buildEvents(history, hospitals) {
  const events = []
  const seenFlag = new Set()
  const seenDrop = new Set()

  history.forEach((h) => {
    ;(h.dropped_clients || []).forEach((id) => {
      if (seenDrop.has(id)) return
      seenDrop.add(id)
      events.push({ round: h.round, tone: 'slate', title: `Hospital ${label(id)} went offline`, detail: 'Training continued with the remaining hospitals.' })
    })
    ;(h.flagged_clients || []).forEach((id) => {
      if (seenFlag.has(id)) return
      seenFlag.add(id)
      const d = (h.flagged_detail || []).find((x) => x.id === id)
      events.push({
        round: h.round,
        tone: 'amber',
        title: `Update from ${label(id)} flagged`,
        detail: d
          ? `Update norm ${d.norm} was above the limit ${d.threshold}, so its influence was reduced.`
          : 'It looked like an outlier, so its influence was reduced.',
      })
    })
    const received = hospitals - (h.dropped_clients || []).length
    events.push({
      round: h.round,
      tone: 'teal',
      title: `Round ${h.round} aggregated`,
      detail: `${received} update${received === 1 ? '' : 's'} received, ${kb(h.bytes_sent)} KB sent, ${h.seconds} s.`,
    })
  })
  return events.reverse()
}

export default function EventLog({ history, hospitals }) {
  const events = buildEvents(history, hospitals)
  return (
    <Panel title={`Event log (${events.length})`} note="Newest first. Built from the per-round data of this run.">
      <ul className="max-h-64 divide-y overflow-y-auto text-sm">
        {events.map((e, i) => (
          <li key={i} className="flex gap-3 py-2">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[e.tone]}`} />
            <div className="flex-1">
              <div className="font-medium">{e.title}</div>
              <div className="text-xs text-slate-500">{e.detail}</div>
            </div>
            <span className="text-xs text-slate-400">Round {e.round}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}