import { useState } from 'react'

const warehouses = [
  { country: 'UAE', fields: [['Name', '(customer Name)'], ['Street', 'Naif Deira Street Opposite City Burger Restaurant'], ['Building Name/Apartment', 'Gift Land Building 111'], ['Emirates/City', 'Dubai'], ['District', 'Naif'], ['Country', 'United Arab Emirates'], ['Phone No', '0588164478'], ['Zip/Post code', '00000']] },
  { country: 'USA', fields: [['First Name', 'Jude Tadeo'], ['Last Name', 'Ntege'], ['Address 1', '4297 Express Lane, Sarasota, FL 34249'], ['Address 2', 'EBB 36642'], ['City', 'Sarasota'], ['State', 'Florida'], ['ZIP Code', '34249-2602'], ['Phone No', '9413262501']] },
  { country: 'United Kingdom', fields: [['First Name', 'Jude Tadeo'], ['Second Name', 'Ntege'], ['Address 1', 'UK SNS Unit 9 Skyport Drive'], ['Address 2', 'EBB 36642'], ['City', 'West Drayton'], ['State', 'Harmondsworth'], ['Zip Code', 'UB7 0LB'], ['Phone No', '01753-210399']] },
]
const chinaAddress = 'MR SQOOP\nRoom 1F222, 1st Floor, Tangqi Foreign Trade Clothing, No. 132 Guangyuan West Road, Yuexiu District, Guangzhou, China\nPhone: 150 1840 3040'
const steps = [
  ['Get Your International Warehouse Address', 'Select your preferred country (USA, UK, UAE or China). Copy the Mr Sqoop Express warehouse address provided on our website.'],
  ['Shop from Your Favourite Online Store', 'Visit your preferred online shopping store, select the items you wish to purchase and proceed to checkout.'],
  ['Enter Our Warehouse Address', 'At checkout, paste the Mr Sqoop Express warehouse address into the shipping address section. Ensure all address details are entered correctly before completing your purchase.'],
  ['Complete Your Purchase', 'Pay for your order directly on the online store. Once your purchase is complete, share your order confirmation and order details or summary with us via WhatsApp.'],
  ['We Receive & Process Your Package', 'Your package is received at our international warehouse, and we prepare it for shipping to Uganda.'],
  ['Ship to Uganda', 'We handle the international shipping process and keep you informed about your shipment.'],
  ['Receive Your Order', "Once your package arrives in Uganda, we'll notify you regarding collection or delivery arrangements."],
]

function CopyButton({ text, label }: { text: string; label: string }) {
  const [message, setMessage] = useState('')
  async function copy() {
    try { await navigator.clipboard.writeText(text); setMessage('Copied!') }
    catch { setMessage('Could not copy. Select and copy the address text above.') }
  }
  return <span className="block">
    <button type="button" onClick={() => void copy()} aria-label={label} className="rounded-full border border-[#E8B923]/60 px-4 py-2 text-sm font-semibold text-[#E8B923] hover:bg-[#E8B923]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8B923]">{label}</button>
    <span role="status" className="mt-1 block text-xs text-neutral-300">{message}</span>
  </span>
}

export function ShippingGuide() {
  const [showHowItWorks, setShowHowItWorks] = useState(false)
  return <div className="mt-12 space-y-10 border-t border-neutral-800 pt-8">
    <nav aria-label="Shipping information" className="flex flex-wrap gap-4 text-sm font-semibold text-[#E8B923]">
      <a href="#warehouse-addresses" className="underline underline-offset-4">Warehouse addresses</a>
      <button type="button" aria-expanded={showHowItWorks} aria-controls="how-it-works" onClick={() => setShowHowItWorks(value => !value)} className="underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8B923]">How It Works</button>
    </nav>
    <section id="warehouse-addresses" className="scroll-mt-32">
      <h2 className="text-xl font-bold text-white">International Warehouse Addresses</h2>
      <p className="mt-2 text-sm leading-relaxed text-neutral-400">Choose your shipping country and copy the details at checkout. For UAE, replace “(customer Name)” with your own name.</p>
      <div className="mt-5 space-y-5">
        {warehouses.map(warehouse => <details key={warehouse.country} className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
          <summary className="cursor-pointer text-lg font-bold text-[#E8B923] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8B923]">{warehouse.country}</summary>
          <div className="mt-4">
          <dl className="space-y-4">{warehouse.fields.map(([label, value]) => <div key={label} className="border-b border-neutral-800 pb-3">
            <dt className="text-xs text-neutral-400">{label}</dt><dd className="mt-1 break-words text-sm text-white"><span className="mb-2 block select-text">{value}</span>{!(warehouse.country === 'UAE' && label === 'Name') && <CopyButton text={value} label={`Copy ${label}`} />}</dd>
          </div>)}</dl>
          <div className="mt-4"><CopyButton text={warehouse.fields.map(([k, v]) => `${k}: ${v}`).join('\n')} label={`Copy full ${warehouse.country} address`} /></div>
        </div>
        </details>)}
        <details className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
          <summary className="cursor-pointer text-lg font-bold text-[#E8B923] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8B923]">China</summary>
          <div className="mt-4">
          <p className="mb-5 whitespace-pre-line break-words text-base leading-relaxed text-white">{chinaAddress}</p>
          <CopyButton text={chinaAddress} label="Copy full address" />
        </div>
        </details>
      </div>
    </section>
    <section id="how-it-works" hidden={!showHowItWorks} className="scroll-mt-32">
      <h2 className="text-xl font-bold text-white">How It Works</h2>
      <ol className="mt-5 space-y-6">{steps.map(([title, description], i) => <li key={title} className="flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8B923] font-bold text-black">{i + 1}</span>
        <div><h3 className="font-bold text-white">{title}</h3><p className="mt-2 text-sm leading-relaxed text-neutral-400">{description}</p></div>
      </li>)}</ol>
    </section>
  </div>
}
