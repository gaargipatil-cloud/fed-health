import { useState } from 'react'
import { Info } from 'lucide-react'

// Small "i" button that explains how a number was measured
export default function InfoTip({ text }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative inline-block align-middle" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label="How this is measured"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="ml-1 text-slate-400 hover:text-teal-700"
      >
        <Info size={13} />
      </button>
      {open && (
        <span role="tooltip" className="absolute left-1/2 top-5 z-20 w-64 -translate-x-1/2 rounded-lg bg-slate-900 p-2 text-xs font-normal normal-case leading-snug tracking-normal text-white shadow-lg">
          {text}
        </span>
      )}
    </span>
  )
}