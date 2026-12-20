import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { GA_MEASUREMENT_ID } from '../../config/analytics'

function optedOut() {
  let off = false
  try {
    off = localStorage.getItem('ptc-analytics') === 'off'
  } catch {
    // storage can be blocked (private mode, strict privacy settings)
  }
  // navigator.webdriver is true for the build-time prerender browser, so builds don't count as visits.
  return off || navigator.doNotTrack === '1' || navigator.webdriver === true
}

// Sign-in and the private client portal stay out of analytics.
const PRIVATE_PATH = /^\/(leads|dashboard|account|auth|login)(\/|$)/

let gaLoaded = false

function recordContact(event) {
  if (optedOut() || PRIVATE_PATH.test(window.location.pathname)) return
  const link = event.target.closest?.('a[href]')
  if (!link) return
  const method = link.hostname === 'wa.me' ? 'whatsapp'
    : link.protocol === 'tel:' ? 'phone'
    : link.protocol === 'mailto:' ? 'email'
    : link.hash === '#google-check' ? 'free_check'
    : null
  if (method==='whatsapp' || method==='phone') track(method+'_click')
  if (method) window.gtag?.('event', 'contact_click', { method, page_path: window.location.pathname })
}

let editing = ''
function track(name, extra={}) {
  const page_path=window.location.pathname
  if (!optedOut() && !PRIVATE_PATH.test(page_path)) window.gtag?.('event',name,{page_path,...extra})
}
function begin(event) {
  if(editing || optedOut()) return
  const form=event.target.closest?.('main form')
  if(!form) return
  editing=form.closest('#google-check')?'google_check':form.closest('#requests')?'request':
    form.matches('.contact-form')?'contact':location.pathname.startsWith('/start-project')?'project':''
  if(editing) track('form_start',{form_type:editing})
}
function abandon() {
  if(editing) track('form_abandonment',{form_type:editing})
  editing=''
}
function conversion(event) {
  if(['book_consultation','audit_request'].includes(event.detail)) track(event.detail)
}
function recordLead(event) {
  if(event.type==='ptc:lead') editing=''
  if (optedOut() || PRIVATE_PATH.test(window.location.pathname)) return
  window.gtag?.('event', event.type === 'ptc:lead' ? 'generate_lead' : 'lead_delivery_error', {
    form_type: event.detail,
    page_path: window.location.pathname,
  })
}

function loadGoogleAnalytics(id) {
  if (gaLoaded) return
  gaLoaded = true
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  // GA4's enhanced measurement counts later in-app page changes from browser history events.
  window.gtag('config', id)
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`
  document.head.appendChild(script)
}

export default function Analytics() {
  const location = useLocation()

  useEffect(() => {
    if (optedOut() || PRIVATE_PATH.test(location.pathname)) return undefined

    if (GA_MEASUREMENT_ID) {
      loadGoogleAnalytics(GA_MEASUREMENT_ID)
    }

    const page=location.pathname.replace(/\/$/,'')
    if(page==='/pricing') track('pricing_view')
    if(page==='/work'||page.startsWith('/work/')) track('portfolio_view')
    const endpoint = import.meta.env.VITE_ANALYTICS_ENDPOINT
    if (!endpoint) return undefined

    const payload = {
      path: location.pathname,
      referrer: document.referrer || null,
      ts: Date.now(),
    }

    try {
      navigator.sendBeacon?.(endpoint, JSON.stringify(payload))
    } catch {
      // ignore analytics failures
    }

    return undefined
  }, [location.pathname])

  useEffect(()=> {
    const path=location.pathname
    return ()=>{
      if(editing) track('form_abandonment',{form_type:editing,page_path:path})
      editing=''
    }
  },[location.pathname])

  useEffect(() => {
    document.addEventListener('input',begin,true)
    window.addEventListener('pagehide',abandon)
    window.addEventListener('ptc:conversion',conversion)
    document.addEventListener('click', recordContact, true)
    window.addEventListener('ptc:lead', recordLead)
    window.addEventListener('ptc:delivery-error', recordLead)
    return () => {
      document.removeEventListener('input',begin,true)
      window.removeEventListener('pagehide',abandon)
      window.removeEventListener('ptc:conversion',conversion)
      document.removeEventListener('click', recordContact, true)
      window.removeEventListener('ptc:lead', recordLead)
      window.removeEventListener('ptc:delivery-error', recordLead)
    }
  }, [])

  return null
}
