import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'

const STEPS = [
  { path: '/', title: 'The network', text: 'Simulated hospitals train on their own data and share only model updates. Switch the disease tabs, and notice the gain over local-only accuracy.' },
  { path: '/hospitals', title: 'Who benefits', text: 'Each hospital alone against after collaborating. Look at which hospital gains most.' },
  { path: '/training', title: 'Run a scenario', text: 'Press a scenario preset, then Start training. When it finishes, drag the Replay slider to watch hospitals get flagged or go offline.' },
  { path: '/attack', title: 'Privacy attack', text: 'Switch privacy protection off and on and watch the attacker success meter fall towards 50%.' },
  { path: '/secure-aggregation', title: 'What the server sees', text: 'Compare the readable updates with the masked ones. The sum stays the same.' },
  { path: '/security', title: 'Malicious clients', text: 'A plain average is pulled off course by attackers. Robust methods hold up.' },
  { path: '/compare', title: 'Compare runs', text: 'Select two of your saved runs and read the differences, then look at the trade-off charts.' },
  { path: '/clinician', title: 'Supporting clinicians', text: 'Change the values. Note the explanation of what pushed the estimate and the refer-to-clinician state.' },
  { path: '/limits', title: 'Assumptions and limits', text: 'What this prototype assumes and where it stops.' },
]

export default function GuidedTour({ open, onClose }) {
  const [i, setI] = useState(0)
  const navigate = useNavigate()

  useEffect(() => { if (open) setI(0) }, [open])
  useEffect(() => { if (open) navigate(STEPS[i].path) }, [open, i])

  if (!open) return null
  const step = STEPS[i]
  return (
    <div className="fixed bottom-4 right-4 z-30 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl" role="dialog" aria-label="Guided demo">
      <div className="flex items-start justify-between">
        <div className="text-xs font-medium uppercase tracking-wide text-teal-700">Step {i + 1} of {STEPS.length}</div>
        <button onClick={onClose} aria-label="Close guided demo" className="text-slate-400 hover:text-slate-700"><X size={16} /></button>
      </div>
      <div className="mt-1 font-semibold">{step.title}</div>
      <p className="mt-1 text-sm text-slate-600">{step.text}</p>
      <div className="mt-3 flex justify-between">
        <button disabled={i === 0} onClick={() => setI(i - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 disabled:opacity-40">Back</button>
        {i < STEPS.length - 1 ? (
          <button onClick={() => setI(i + 1)} className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800">Next</button>
        ) : (
          <button onClick={onClose} className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800">Finish</button>
        )}
      </div>
    </div>
  )
}