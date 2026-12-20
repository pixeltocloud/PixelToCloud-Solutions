import { contact } from '../data/founders'

// Retain only a digest and a random reference for retries after an uncertain response.
const pending = new Map()

// Keep only broad channel labels, never arbitrary URLs, referrer paths or tracking IDs.
function channel() {
  try {
    if(navigator.doNotTrack==='1' || localStorage.getItem('ptc-analytics')==='off') return ''
    const params=new URLSearchParams(location.search)
    const known=['google','bing','instagram','facebook','linkedin','whatsapp','email','newsletter','qr','referral']
    const source=params.get('utm_source')?.toLowerCase()
    const ref=document.referrer && new URL(document.referrer)
    const label=params.has('gclid')?'google-ads':known.includes(source)?source:
      ref && ref.origin!==location.origin ? (known.find(name=>ref.hostname.split('.').includes(name)) || 'referral') : ''
    if(label) sessionStorage.setItem('ptc-source',label)
    return sessionStorage.getItem('ptc-source') || 'direct'
  } catch {return ''}
}
channel()

export async function submitInquiry(fields) {
  const page = window.location.pathname.replace(/\/*$/, '/')
  const type = fields.requestType === 'Free Google check' ? 'google_check'
    : page === '/start-project/' ? 'project' : 'contact'
  const details = Object.fromEntries(Object.entries(fields).filter(([key]) => key !== '_subject'))
  const source=channel()
  if(source && /^[a-z-]{1,32}$/.test(source)) details.source=source
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const bytes = new TextEncoder().encode(JSON.stringify([page, details]))
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).join('-')
    const id = pending.get(hash) || crypto.randomUUID()
    pending.set(hash, id)
    const response = await fetch(contact.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: contact.publishableKey },
      body: JSON.stringify({ p_id: id, p_page: page, p_fields: details }),
      signal: controller.signal,
    })
    if (!response.ok || await response.json() !== id) throw new Error('Storage not confirmed')
    pending.delete(hash)
  } catch (error) {
    window.dispatchEvent(new CustomEvent('ptc:delivery-error', { detail: type }))
    throw error
  } finally {
    clearTimeout(timer)
  }
  window.dispatchEvent(new CustomEvent('ptc:lead', { detail: type }))
}
