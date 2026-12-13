const STATUS_COLOR = { active: '#0d9488', flagged: '#d97706', dropped: '#94a3b8' }

export default function Network({ hospitals }) {
  const cx = 200, cy = 150, r = 105
  return (
    <svg viewBox="0 0 400 300" className="h-72 w-full" role="img" aria-label="Hospitals connected to the aggregation server">
      {hospitals.map((h, i) => {
        const a = (2 * Math.PI * i) / hospitals.length - Math.PI / 2
        const x = cx + r * Math.cos(a)
        const y = cy + r * Math.sin(a)
        const color = STATUS_COLOR[h.status] || '#0d9488'
        return (
          <g key={h.id}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke={color} strokeWidth="2" strokeDasharray={h.status === 'dropped' ? '4 4' : undefined} />
            <circle cx={x} cy={y} r="22" fill="white" stroke={color} strokeWidth="3" />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="#0f172a">{h.id.toUpperCase()}</text>
          </g>
        )
      })}
      <circle cx={cx} cy={cy} r="34" fill="#0f766e" />
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize="10" fill="white">Aggregation</text>
      <text x={cx} y={cy + 11} textAnchor="middle" fontSize="10" fill="white">server</text>
    </svg>
  )
}