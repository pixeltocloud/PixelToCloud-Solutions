import { contact } from '../data/founders'
import { brand } from '../config/brand'

/**
 * Sends a website enquiry through FormSubmit.
 * Throws unless the service confirms it accepted the message, so the form never
 * tells a visitor "sent" when it was not.
 */
export async function submitInquiry(fields) {
  const { _subject, ...rest } = fields
  const type = fields.requestType === 'Free Google check' ? 'google_check'
    : window.location.pathname.startsWith('/start-project') ? 'project' : 'contact'
  // Let the browser set the multipart boundary and avoid a JSON preflight.
  const body = new FormData()
  for (const [key, value] of Object.entries({
    ...rest,
    _subject: (_subject || `${brand.name} inquiry from ${fields.name || 'a visitor'}`).replace(/[\r\n]+/g, ' ').slice(0, 150),
    _template: 'table',
    page: window.location.origin + window.location.pathname,
  })) {
    if (value != null) body.set(key, Array.isArray(value) ? value.join(', ') : value)
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const response = await fetch(contact.formEndpoint, {
      method: 'POST', headers: { Accept: 'application/json' }, body, signal: controller.signal,
    })
    if (!response.ok) throw new Error('Submission failed')
    const result = await response.json()
    if (result?.success !== 'true' && result?.success !== true) throw new Error('Submission rejected')
  } catch (error) {
    window.dispatchEvent(new CustomEvent('ptc:delivery-error', { detail: type }))
    throw error
  } finally {
    clearTimeout(timer)
  }
  window.dispatchEvent(new CustomEvent('ptc:lead', { detail: type }))
}
