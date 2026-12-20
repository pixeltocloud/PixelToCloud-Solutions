import { contact } from '../data/founders'

// Retain only a digest and a random reference for retries after an uncertain response.
const pending = new Map()

export async function submitInquiry(fields) {
  const page = window.location.pathname.replace(/\/*$/, '/')
  const type = fields.requestType === 'Free Google check' ? 'google_check'
    : page === '/start-project/' ? 'project' : 'contact'
  const details = Object.fromEntries(Object.entries(fields).filter(([key]) => key !== '_subject'))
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
