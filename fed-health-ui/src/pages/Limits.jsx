import SourceBadge from '../components/SourceBadge'
import Panel from '../components/Panel'

// Edit these lists after you confirm the details with the backend team, so they match the real system.
const ROLE = [
  'This prototype shows how several hospitals could improve a shared model without sending patient records to a central place.',
  'It is meant to support qualified healthcare professionals, never to replace their judgement.',
  'It is not a medical device and must not be used for diagnosis or treatment decisions.',
]

const ASSUMPTIONS = [
  'All patient data is synthetic or comes from public research datasets. No real patient data is used.',
  'The hospitals are simulated. A real deployment would involve separate organisations, networks, legal agreements and data governance.',
  'Each hospital trains locally and shares only model updates with the aggregation server.',
  'The four conditions shown (diabetes, heart attack, cancer and asthma) are examples chosen to demonstrate the approach.',
]

const LIMITS = [
  'Accuracy figures come from simple models on small datasets, so they do not show what would happen on real clinical data.',
  'Secure aggregation and secure communication are demonstrated as a simulation of the idea. They are not a hardened production implementation.',
  'The privacy risk measure covers one kind of attack (membership inference). It does not prove that no other leak is possible.',
  'Differential privacy lowers accuracy. The privacy budget shown is a modelling choice and not a guarantee about any real person.',
  'The system has not been tested for fairness across patient groups, and has not been clinically validated.',
]

function List({ items }) {
  return (
    <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
      {items.map((t) => <li key={t}>{t}</li>)}
    </ul>
  )
}

export default function Limits() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Assumptions and limitations</h1>
      <p className="mt-1 text-sm text-slate-600">What this prototype assumes, and where it stops.</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Intended role"><List items={ROLE} /></Panel>
        <Panel title="Assumptions"><List items={ASSUMPTIONS} /></Panel>
        <Panel title="Limitations"><List items={LIMITS} /></Panel>
      </div>
    </div>
  )
}