import InfoTip from './InfoTip'

export default function Panel({ title, note, info, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      {title && (
        <h2 className="mb-3 text-sm font-semibold tracking-tight text-slate-800">
          {title}
          {info && <InfoTip text={info} />}
        </h2>
      )}
      {children}
      {note && <p className="mt-3 text-xs text-slate-500">{note}</p>}
    </section>
  )
}