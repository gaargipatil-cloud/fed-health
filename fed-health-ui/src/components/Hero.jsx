import CountUp from './CountUp'

function Constellation({ count }) {
  const cx = 150, cy = 120, r = 85
  const nodes = Array.from({ length: count }, (_, i) => {
    const a = (2 * Math.PI * i) / count - Math.PI / 2
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
  })
  return (
    <svg viewBox="0 0 300 240" className="float h-56 w-full max-w-sm" role="img" aria-label="Hospitals sending model updates to a shared server">
      {nodes.map((n, i) => (
        <g key={i}>
          <line x1={n.x} y1={n.y} x2={cx} y2={cy} stroke="rgba(94,234,212,0.35)" strokeWidth="1.5" />
          <circle r="3" fill="#5eead4" className="motion-reduce:hidden">
            <animateMotion dur="2.6s" begin={`${i * 0.4}s`} repeatCount="indefinite" path={`M ${n.x} ${n.y} L ${cx} ${cy}`} />
          </circle>
          <circle cx={n.x} cy={n.y} r="14" fill="#0f1b33" stroke="#5eead4" strokeWidth="2" />
          <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="10" fill="#e2e8f0">H{i + 1}</text>
        </g>
      ))}
      <circle cx={cx} cy={cy} r="26" fill="#14b8a6" />
      <circle cx={cx} cy={cy} r="34" fill="none" stroke="#5eead4" strokeOpacity="0.4" />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="10" fontWeight="600" fill="#0a1120">Server</text>
    </svg>
  )
}

export default function Hero({ hospitals, gain, diseaseName }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink-950 via-ink-900 to-ink-700 p-6 text-white shadow-xl sm:p-8">
      <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
      <div className="relative grid items-center gap-6 lg:grid-cols-2">
        <div>
          <div className="mb-3 inline-block rounded-full border border-teal-300/30 bg-teal-300/10 px-3 py-1 text-xs font-medium text-teal-200">
            Federated learning for healthcare
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Hospitals learn together.
            <span className="block bg-gradient-to-r from-teal-300 to-cyan-300 bg-clip-text text-transparent">Patient records stay home.</span>
          </h1>
          <p className="mt-3 max-w-md text-sm text-slate-300">
            Each hospital trains on its own {diseaseName.toLowerCase()} data and shares only model updates. The shared model is then protected, tested against attacks and compared with training alone.
          </p>
          <div className="mt-5 grid max-w-md grid-cols-3 gap-3">
            <div>
              <div className="text-2xl font-semibold text-teal-300"><CountUp value={hospitals} /></div>
              <div className="text-[11px] text-slate-400">Hospitals</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-teal-300"><CountUp value={gain} decimals={1} prefix={gain >= 0 ? '+' : ''} suffix=" pts" /></div>
              <div className="text-[11px] text-slate-400">Over training alone</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-teal-300"><CountUp value={0} /></div>
              <div className="text-[11px] text-slate-400">Raw records shared</div>
            </div>
          </div>
        </div>
        <div className="flex justify-center"><Constellation count={Math.max(3, hospitals)} /></div>
      </div>
    </section>
  )
}