export default function DiseaseTabs({ diseases, value, onChange }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {diseases.map((d) => (
        <button
          key={d.id}
          onClick={() => onChange(d.id)}
          className={`rounded-full border px-4 py-1.5 text-sm ${
            value === d.id ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {d.name}
          {d.source && (
            <span
              className={`ml-2 text-[10px] font-semibold uppercase ${
                value === d.id ? 'text-teal-100' : d.source === 'live' ? 'text-teal-700' : 'text-amber-700'
              }`}
            >
              {d.source === 'live' ? 'live' : 'sim'}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}