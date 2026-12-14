// Shows whether the numbers on screen were measured by the backend or simulated
export default function SourceBadge({ source }) {
  if (!source) return null
  const live = source === 'live'
  return (
    <span
      className={`ml-2 inline-block rounded-full px-2 py-0.5 align-middle text-xs font-medium ${
        live ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-900'
      }`}
    >
      {live ? 'Measured by backend' : 'Simulated'}
    </span>
  )
}