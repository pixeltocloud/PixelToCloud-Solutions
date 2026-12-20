import { contact } from '../data/founders'
import { brand } from '../config/brand'

/**
 * Sends a website enquiry by email through Web3Forms.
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
    access_key: contact.formAccessKey,
    subject: _subject || `${brand.name} inquiry from ${fields.name || 'a visitor'}`,
    from_name: 'PixelToCloud website',
    replyto: fields.email || undefined,
    botcheck: '',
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
    if (!response.ok || (await response.json())?.success !== true) throw new Error('Submission failed')
  } catch (error) {
    window.dispatchEvent(new CustomEvent('ptc:delivery-error', { detail: type }))
    throw error
  } finally {
    clearTimeout(timer)
  }
  window.dispatchEvent(new CustomEvent('ptc:lead', { detail: type }))
}
