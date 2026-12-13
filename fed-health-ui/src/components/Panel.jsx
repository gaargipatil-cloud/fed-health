export default function Panel({ title, note, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      {title && <h2 className="mb-2 text-sm font-semibold text-slate-700">{title}</h2>}
      {children}
      {note && <p className="mt-2 text-xs text-slate-500">{note}</p>}
    </section>
  )
}