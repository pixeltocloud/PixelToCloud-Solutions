// Run against an existing dist containing these changes. Never build or send a real enquiry.
import assert from 'node:assert/strict'
import { preview } from 'vite'
import puppeteer from 'puppeteer-core'
import { Launcher } from 'chrome-launcher'
import { packages, formatPrice } from '../src/data/pricing.js'
import { monthlyPlans } from '../src/data/offerings.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const base = server.resolvedUrls.local[0]
let browser
try {
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || Launcher.getInstallations()[0],
    args: process.env.GITHUB_ACTIONS ? ['--no-sandbox'] : [],
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(8000)
  await page.setViewport({ width: 360, height: 800 })
  const calls = []
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setBypassServiceWorker(true)
  await page.setRequestInterception(true)
  page.on('request', request => {
    if (request.url().endsWith('/rest/v1/rpc/submit_enquiry')) {
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,apikey' }
      if (request.method() === 'OPTIONS') return request.respond({ status: 204, headers })
      const body = JSON.parse(request.postData())
      calls.push(body)
      // Simulate a storage mismatch before confirming each retry.
      return request.respond({ headers, contentType: 'application/json',
        body: JSON.stringify(calls.length % 2 ? null : body.p_id) })
    }
    return request.url().startsWith(base) || request.url().startsWith('data:') ? request.continue() : request.abort()
  })
  await page.evaluateOnNewDocument(() => {
    window.conversions = []
    window.addEventListener('ptc:conversion', event => window.conversions.push(event.detail))
  })
  const click = selector => page.$eval(selector, el => el.click())
  const events = () => page.evaluate(() => window.conversions)
  const fits = async selector => assert.ok(await page.$eval(selector, el => el.scrollWidth <= el.clientWidth + 1))
  await page.goto(base)
  await page.waitForSelector('#estimate')
  await fits('#estimate')
  await page.goto(base + 'pricing/')
  await page.waitForSelector('#estimate')
  const plan = packages[1]
  const extras = monthlyPlans.slice(0, 2)
  await page.select('#estimate select', plan.id)
  for (const extra of extras) await click('#estimate input[value="' + extra.id + '"]')
  for (const currency of ['INR', 'USD']) {
    await page.select('#estimate label:nth-child(2) select', currency)
    const monthly = extras.reduce((sum, extra) => sum + extra.price[currency], 0)
    const amounts = [plan.price[currency], monthly, plan.price[currency] + monthly]
    assert.deepEqual(await page.$$eval('#estimate output strong', els => els.map(el => el.textContent)),
      amounts.map(value => formatPrice(value, currency)))
  }
  await click('#estimate button')
  await page.waitForSelector('#estimate[lang=hi]')
  await fits('#estimate')
  assert.deepEqual(await events(), [])

  for (const kind of ['consultation', 'audit']) {
    if (kind === 'audit') {
      await page.goto(base + 'pricing/')
      await page.waitForSelector('#estimate')
    }
    await click('#estimate a[href*="request=' + kind + '"]')
    await page.waitForSelector('#requests')
    const consultation = kind === 'consultation'
    assert.equal(await page.$eval('#requests', el => el.lang), consultation ? 'hi' : 'en')
    await fits('#requests')
    const before = calls.length
    const submit = () => click('#requests button[type=submit]')
    await submit()
    assert.equal(calls.length, before)
    const date = await page.$eval('#requests', el => el.querySelector('[name=date]')?.min)
    const fields = { name: 'Example', email: 'sample@example.com', country: 'India', notes: 'Review mobile layout',
      ...(consultation ? { date, slot: '10:00–12:00' } : { url: 'https://example.org/' }) }
    await page.$eval('#requests form', (form, values) => {
      for (const [key, value] of Object.entries(values)) form.elements.namedItem(key).value = value
    }, fields)
    await submit()
    await page.waitForSelector('#requests [data-status=error]')
    assert.deepEqual(await events(), [])
    await submit()
    await page.waitForSelector('#requests [data-status=saved]')
    assert.equal(calls.length, before + 2)
    const saved = calls.at(-1)
    assert.deepEqual(saved, calls.at(-2))
    assert.equal(saved.p_page, '/contact/')
    assert.deepEqual(Object.keys(saved.p_fields).sort(),
      ['budget', 'country', 'coupon', 'email', 'message', 'name', 'phone', 'projectType', 'source', 'timeline'])
    const { message } = saved.p_fields
    assert.ok(message.includes(fields.notes))
    if (consultation) {
      assert.ok(message.includes(date + ' ' + fields.slot + ' IST'))
      assert.match(message, /unconfirmed/)
      assert.match(message, /Estimate: .*बिज़नेस/)
    } else {
      assert.ok(message.includes('Website audit request: ' + fields.url))
    }
    assert.deepEqual(await events(), [consultation ? 'book_consultation' : 'audit_request'])
  }
  assert.deepEqual(errors, [])
  console.log('Conversion checks passed')
} finally {
  await browser?.close()
  await server.close()
}
