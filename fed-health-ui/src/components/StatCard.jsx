import InfoTip from './InfoTip'

const TONES = {
  default: 'text-slate-900',
  good: 'text-teal-700',
  warn: 'text-amber-600',
}

export default function StatCard({ label, value, hint, tone = 'default', info }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
        {info && <InfoTip text={info} />}
      </div>
      <div className={`mt-1 text-2xl font-semibold ${TONES[tone]}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  )
}