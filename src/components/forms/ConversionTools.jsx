import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { packages, formatPrice } from '../../data/pricing'
import { monthlyPlans } from '../../data/offerings'
import { useCurrency } from '../../lib/currency'
import { submitInquiry } from '../../lib/inquiry'
import './ConversionTools.css'

const hindiNames = {
  starter: 'स्टार्टर', business: 'बिज़नेस', growth: 'ग्रोथ',
  care: 'वेबसाइट देखभाल', google: 'Google पर प्रचार',
  social: 'सोशल मीडिया', whatsapp: 'WhatsApp सहायक',
}

function Language({ hi, change }) {
  return (
    <button type="button" lang={hi ? 'en' : 'hi'} onClick={() => change(!hi)}>
      {hi ? 'English' : 'हिन्दी'}
    </button>
  )
}

export function Estimate() {
  const [hi, setHi] = useState(false)
  const [currency, setCurrency] = useCurrency()
  const [site, setSite] = useState(packages[0].id)
  const [extras, setExtras] = useState([])
  const selected = packages.find(plan => plan.id === site)
  const plans = monthlyPlans.filter(plan => extras.includes(plan.id))
  const once = selected?.price[currency] ?? 0
  const monthly = plans.reduce((sum, plan) => sum + plan.price[currency], 0)
  const money = amount => formatPrice(amount, currency)
  const label = plan => (hi && hindiNames[plan.id]) || plan.name
  const summary = [selected, ...plans].filter(Boolean).map(label).join(', ')
  const estimate = summary && summary + ' — ' + money(once) + (hi ? ' एक बार, ' : ' once, ') +
    money(monthly) + (hi ? ' प्रति माह' : ' monthly')

  return (
    <section className="conversion" lang={hi ? 'hi' : 'en'} id="estimate" aria-labelledby="estimate-title">
      <div className="conversion-row">
        <h2 id="estimate-title">{hi ? 'खर्च का अनुमान लगाएँ' : 'Estimate your cost'}</h2>
        <Language hi={hi} change={setHi} />
      </div>
      <div className="conversion-grid">
        <label>{hi ? 'वेबसाइट पैकेज' : 'Website package'}
          <select value={site} onChange={e => setSite(e.target.value)}>
            <option value="">{hi ? 'वेबसाइट नहीं चाहिए' : 'No website'}</option>
            {packages.map(plan => <option key={plan.id} value={plan.id}>{label(plan)} · {money(plan.price[currency])}</option>)}
          </select>
        </label>
        <label>{hi ? 'मुद्रा' : 'Currency'}
          <select value={currency} onChange={e => setCurrency(e.target.value)}>
            <option value="INR">₹ INR</option>
            <option value="USD">$ USD</option>
          </select>
        </label>
      </div>
      <fieldset>
        <legend>{hi ? 'वैकल्पिक मासिक सेवाएँ' : 'Optional monthly plans'}</legend>
        <div className="conversion-grid">
          {monthlyPlans.map(plan => (
            <label className="conversion-check" key={plan.id}>
              <input type="checkbox" value={plan.id} checked={extras.includes(plan.id)}
                onChange={e => setExtras(e.target.checked ? [...extras, plan.id] : extras.filter(id => id !== plan.id))} />
              {label(plan)} · {money(plan.price[currency])}
            </label>
          ))}
        </div>
      </fieldset>
      <output aria-live="polite" aria-atomic="true" className="conversion-row">
        <span>{hi ? 'एक बार' : 'One-time'} <strong>{money(once)}</strong></span>
        <span>{hi ? 'प्रति माह' : 'Monthly'} <strong>{money(monthly)}</strong></span>
        <span>{hi ? 'पहला महीना' : 'First month'} <strong>{money(once + monthly)}</strong></span>
      </output>
      <p>{hi ? 'यह शुरुआती अनुमान है। GST और अन्य खर्च अलग हैं।' : 'Starting estimate only. GST and third-party costs are extra.'}
        {extras.includes('whatsapp') && (hi ? ' WhatsApp सेटअप और संदेश शुल्क अलग हैं।' : ' WhatsApp setup and message fees are extra.')}
      </p>
      <div className="conversion-row">
        <Link to="/contact/?request=consultation#requests" state={{ hi, estimate }}>{hi ? 'परामर्श का समय माँगें' : 'Request a consultation'}</Link>
        <Link to="/contact/?request=audit#requests" state={{ hi }}>{hi ? 'वेबसाइट ऑडिट का अनुरोध करें' : 'Request a website audit'}</Link>
      </div>
    </section>
  )
}

function earliestDate() {
  const tomorrow = new Date(Date.now() + 86400000)
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(tomorrow)
}

export function Requests() {
  const { search, state } = useLocation()
  const [hi, setHi] = useState(state?.hi === true)
  const [audit, setAudit] = useState(new URLSearchParams(search).get('request') === 'audit')
  const [status, setStatus] = useState('idle')
  const busy = status === 'sending'
  const estimate = !audit && typeof state?.estimate === 'string' ? state.estimate : ''
  const notice = hi ? 'यह केवल अनुरोध है। समय की पुष्टि अलग से होगी।' : 'This is a request only. Your appointment is not confirmed.'

  async function send(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const read = key => String(data.get(key) || '').trim()
    if (read('company_website')) return
    if (!audit && read('date') < earliestDate()) {
      setStatus('date')
      return
    }
    const message = [
      audit ? 'Website audit request: ' + read('url')
        : 'Consultation request (unconfirmed): ' + read('date') + ' ' + read('slot') + ' IST',
      estimate && 'Estimate: ' + estimate,
      hi && 'Preferred language: Hindi',
      read('notes'),
    ].filter(Boolean).join('\n')
    setStatus('sending')
    try {
      await submitInquiry({
        name: read('name'), email: read('email'), phone: '', country: read('country'),
        projectType: 'Not sure yet',
        budget: 'Not sure yet', timeline: 'Not sure yet', coupon: 'None', message,
      })
    } catch {
      setStatus('error')
      return
    }
    window.dispatchEvent(new CustomEvent('ptc:conversion', {
      detail: audit ? 'audit_request' : 'book_consultation',
    }))
    for (const field of form.querySelectorAll('[name]')) field.value = ''
    setStatus('saved')
  }

  return (
    <section className="conversion" id="requests" lang={hi ? 'hi' : 'en'} aria-labelledby="requests-title">
      <div className="conversion-row">
        <h2 id="requests-title">{hi ? 'ऑडिट या परामर्श' : 'Audit or consultation'}</h2>
        <Language hi={hi} change={setHi} />
      </div>
      <form onSubmit={send} onInput={() => { if (!busy) setStatus('idle') }}>
        <fieldset disabled={busy}>
          <legend>{hi ? 'सभी फ़ील्ड आवश्यक हैं, सिवाय जहाँ वैकल्पिक लिखा है।' : 'All fields required unless marked optional.'}</legend>
          <input hidden name="company_website" tabIndex={-1} autoComplete="off" />
          <label>{hi ? 'अनुरोध चुनें' : 'Request type'}
            <select value={audit ? 'audit' : 'consultation'} onChange={e => {setAudit(e.target.value === 'audit');setStatus('idle')}}>
              <option value="consultation">{hi ? 'परामर्श' : 'Consultation'}</option>
              <option value="audit">{hi ? 'वेबसाइट ऑडिट' : 'Website audit'}</option>
            </select>
          </label>
          {audit ? (
            <label key="audit">{hi ? 'वेबसाइट का लिंक (https:// सहित)' : 'Website URL (include https://)'}
              <input name="url" required type="url" pattern="https?://.+" maxLength={500} />
            </label>
          ) : (
            <div key="slot">
              <p id="slot-note">{notice}</p>
              {estimate && <p>{estimate}</p>}
              <div className="conversion-grid">
                <label>{hi ? 'पसंदीदा तारीख (कल से, भारतीय समय)' : 'Preferred date (from tomorrow, IST)'}
                  <input name="date" type="date" required min={earliestDate()} />
                </label>
                <label>{hi ? 'पसंदीदा समय (भारतीय समय)' : 'Preferred time (IST, UTC+5:30)'}
                  <select name="slot" required defaultValue="" aria-describedby="slot-note">
                    <option value="" disabled>{hi ? 'समय चुनें' : 'Choose a window'}</option>
                    {['10:00–12:00', '12:00–15:00', '15:00–18:00'].map(slot => <option key={slot}>{slot}</option>)}
                  </select>
                </label>
              </div>
            </div>
          )}
          <div className="conversion-grid">
            <label>{hi ? 'नाम' : 'Name'}<input name="name" required pattern=".*\S.*" autoComplete="name" maxLength={100} /></label>
            <label>{hi ? 'ईमेल' : 'Email'}<input name="email" type="email" required pattern=".+@.+[.].+" autoComplete="email" maxLength={254} /></label>
          </div>
          <label>{hi ? 'देश या समय क्षेत्र' : 'Country or time zone'}<input name="country" required pattern=".*\S.*" autoComplete="country-name" maxLength={100} /></label>
          <label>{hi ? 'आपके सवाल (वैकल्पिक)' : 'What should we focus on? (optional)'}<textarea name="notes" maxLength={1000} rows={2} /></label>
          <p>{hi ? 'हम इन विवरणों का उपयोग आपके अनुरोध का जवाब देने के लिए करेंगे।' : 'We’ll use these details to reply to your request.'} <Link to="/privacy">{hi ? 'गोपनीयता नीति' : 'Privacy policy'}</Link></p>
          <button type="submit">{busy ? (hi ? 'भेज रहे हैं…' : 'Sending…') : (hi ? 'अनुरोध भेजें' : 'Send request')}</button>
        </fieldset>
        <div role="status" data-status={status}>
          {status === 'saved' && <p>{hi ? 'अनुरोध प्राप्त हुआ।' : 'Request received.'} {!audit && notice}</p>}
          {status === 'error' && <p>{hi ? 'अनुरोध की पुष्टि नहीं हो सकी। फिर से कोशिश करें।' : 'We could not confirm receipt. Please try again.'}</p>}
          {status === 'date' && <p>{hi ? 'कल या उसके बाद की तारीख चुनें।' : 'Choose tomorrow or later in India.'}</p>}
        </div>
      </form>
    </section>
  )
}
