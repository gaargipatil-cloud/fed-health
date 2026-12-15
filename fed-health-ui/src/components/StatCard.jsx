import InfoTip from './InfoTip'

const TONES = {
  default: { text: 'text-slate-900', bar: 'from-slate-300 to-slate-200' },
  good: { text: 'text-teal-700', bar: 'from-teal-500 to-cyan-400' },
  warn: { text: 'text-amber-600', bar: 'from-amber-500 to-orange-400' },
}

export default function StatCard({ label, value, hint, tone = 'default', info }) {
  const t = TONES[tone] || TONES.default
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${t.bar}`} />
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
        {info && <InfoTip text={info} />}
      </div>
      <div className={`num mt-1 text-2xl font-semibold ${t.text}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  )
}