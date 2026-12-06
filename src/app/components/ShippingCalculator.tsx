import { useRef, useState } from 'react'

const destinations = [
  { country: 'USA', rate: 29.5, days: 15 },
  { country: 'UK', rate: 24.5, days: 15 },
  { country: 'UAE', rate: 12.5, days: 5 },
  { country: 'China', rate: 19.5, days: 7 },
]
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8B923]'

export function ShippingCalculator() {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [country, setCountry] = useState('USA')
  const [weight, setWeight] = useState('1')
  const destination = destinations.find(item => item.country === country)!
  const kg = Number(weight)
  const valid = weight.trim() !== '' && Number.isFinite(kg) && kg > 0
  const specialCharges = country === 'USA' || country === 'UK'

  return <>
    <button ref={trigger} type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" aria-label="Estimated Rate Calculator" title="Estimated Rate Calculator" className={`fixed right-4 top-11 z-[60] rounded-xl bg-black p-1 md:right-6 md:top-12 ${focus}`}>
      <img src="/images/mrsqoop-calculator-v2.png" alt="" width="72" height="88" className="h-16 w-auto object-contain md:h-20" />
    </button>
    <dialog ref={dialog} aria-labelledby="shipping-calculator-title" onClose={() => trigger.current?.focus()} className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl border border-neutral-700 bg-neutral-950 p-5 text-white shadow-2xl backdrop:bg-black/80">
      <div className="flex items-start justify-between gap-4">
        <h2 id="shipping-calculator-title" className="text-xl font-bold">Estimated Rate Calculator</h2>
        <button type="button" onClick={() => dialog.current?.close()} className={`rounded-lg px-2 py-1 text-sm text-[#E8B923] ${focus}`}>Close</button>
      </div>
      <p className="mt-2 text-sm text-neutral-400">Estimate shipping to Uganda in USD using your parcel’s weight.</p>
      <table className="mt-5 w-full text-left text-sm">
        <caption className="sr-only">Shipping rates and estimated delivery times to Uganda</caption>
        <thead className="text-neutral-400"><tr><th scope="col" className="py-2">From</th><th scope="col">USD per kg</th><th scope="col">Business days</th></tr></thead>
        <tbody>{destinations.map(item => <tr key={item.country} className="border-t border-neutral-800"><th scope="row" className="py-2 font-medium">{item.country}</th><td>${item.rate.toFixed(2)}</td><td>{item.days}</td></tr>)}</tbody>
      </table>
      <p className="mt-3 text-sm text-neutral-400">Estimated delivery time starts on the date your parcel arrives at our international shipping address.</p>
      <div className="mt-5 grid grid-cols-2 gap-4">
        <label className="text-sm">Shipping country
          <select value={country} onChange={event => setCountry(event.target.value)} className={`mt-2 block w-full rounded-lg border border-neutral-600 bg-black p-3 text-white ${focus}`}>
            {destinations.map(item => <option key={item.country}>{item.country}</option>)}
          </select>
        </label>
        <label className="text-sm" htmlFor="shipping-weight">Weight (kg)
          <input id="shipping-weight" type="number" min="0.01" step="any" inputMode="decimal" value={weight} onChange={event => setWeight(event.target.value)} aria-invalid={!valid} aria-describedby="shipping-weight-help" className={`mt-2 block w-full rounded-lg border border-neutral-600 bg-black p-3 text-white ${focus}`} />
        </label>
      </div>
      <p id="shipping-weight-help" className="mt-2 text-sm text-neutral-400">Enter a weight greater than zero. Decimal weights are accepted.</p>
      <div role="status" className="mt-5 rounded-xl border border-[#E8B923]/40 p-4">
        <p className="text-sm text-neutral-300">Estimated shipping cost</p>
        <p className="mt-1 text-2xl font-bold text-[#E8B923]">{valid ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(kg * destination.rate) : 'Enter a valid weight'}</p>
        <p className="mt-2 text-sm">{destination.days} business days from arrival at our international address.</p>
      </div>
      {specialCharges && <div className="mt-5 space-y-3 text-sm leading-relaxed text-neutral-300">
        <p>USA and UK only: Customs charges may apply to some items. If applicable, this can only be confirmed once your parcel arrives in Uganda.</p>
        <p>Special goods like phones, laptops, cameras, and similar electronics are charged separately and incur an additional handling fee. These charges are not included in this estimate.</p>
      </div>}
    </dialog>
  </>
}
