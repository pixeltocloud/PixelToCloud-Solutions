// Run against an existing dist containing these changes. Never build or send a real enquiry.
import assert from 'node:assert/strict'
import { preview } from 'vite'
import puppeteer from 'puppeteer-core'
import { Launcher } from 'chrome-launcher'
import { packages, formatPrice } from '../src/data/pricing.js'
import { monthlyPlans } from '../src/data/offerings.js'
import { publicProjects } from '../src/data/caseStudies.js'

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
  for (const width of [320, 375, 430, 510]) {
    await page.setViewport({ width, height: 620, hasTouch: true, isMobile: true })
    await page.goto(base)
    await page.waitForSelector('.px-facts')
    await page.evaluate(() => document.fonts.ready)
    await page.focus('.px-header a[href="#main-content"]')
    assert.ok(await page.$eval('.px-header a:focus', link => link.offsetWidth > 44))
    await page.keyboard.press('Enter')
    await page.waitForSelector('main:focus')
    await page.keyboard.press('Tab')
    assert.ok(await page.$('.px-hero a[href="#google-check"]:focus'))
    await page.keyboard.press('Enter')
    await page.waitForSelector('#google-check:focus')
    await page.goto(base)
    await page.waitForSelector('.px-facts')
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => {
      const chat = document.querySelector('.px-mobile-chat').getBoundingClientRect()
      const menu = document.querySelector('.px-menu-toggle').getBoundingClientRect()
      const brand = document.querySelector('.px-header .px-brand').getBoundingClientRect()
      return document.documentElement.scrollWidth <= innerWidth &&
        chat.width >= 44 && chat.height >= 44 && brand.right < chat.left && chat.right < menu.left &&
        chat.bottom <= document.querySelector('.px-header').getBoundingClientRect().bottom &&
        [...document.querySelectorAll('.px-facts a')].every(link => {
          const rect = link.getBoundingClientRect()
          return rect.width >= 44 && rect.height >= 44 && rect.top > chat.bottom
        })
    }), 'Home links and WhatsApp at ' + width)
    await page.tap('.px-menu-toggle')
    await page.waitForSelector('.px-drawer summary:focus')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.px-drawer details[open]')
    assert.ok(await page.evaluate(() => {
      const targets = document.querySelectorAll('.px-menu-toggle, .px-drawer summary, .px-drawer a')
      return [...targets].every(el => !el.offsetHeight || (el.offsetHeight >= 44 && el.offsetWidth >= 44)) &&
        [...document.querySelectorAll('.px-drawer summary svg')].every(el => el.clientWidth <= 24)
    }), 'Drawer targets at ' + width)
    await page.keyboard.press('Tab')
    assert.ok(await page.$('.px-drawer details a:focus'))
    await page.keyboard.press('Escape')
    await page.waitForSelector('.px-menu-toggle[aria-expanded=false]:focus')
    await page.tap('.px-menu-toggle')
    await page.tap('.px-drawer a[href="/work"]')
    await page.waitForSelector('.work-project-links')
    await page.waitForSelector('.px-menu-toggle[aria-expanded=false]')
    const studies = await page.$$eval('.work-project-links a[href^="/work/"]', links => links.map(a => a.pathname))
    assert.deepEqual(studies.sort(), publicProjects.map(study => '/work/' + study.slug).sort())

    for (const [route, slug] of [['services/ecommerce', 'shridaa-arts'], ['services/web-development', 'dr-archit-joshi'], ['clinics', 'dr-archit-joshi']]) {
      await page.goto(base + route + '/')
      const link = await page.waitForSelector(`.px-example-link[href="/work/${slug}"]`)
      await fits('html')
      assert.ok((await link.boundingBox()).height >= 44)
      await link.focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(path => location.pathname === path, {}, '/work/' + slug)
    }
    await page.goto(base + 'services/google-business-profile/')
    await page.waitForSelector('main a[href="/#google-check"]')
    await fits('html')
    await page.focus('main a[href="/#google-check"]')
    await page.keyboard.press('Enter')
    await page.waitForSelector('#google-check:focus')
    assert.ok(await page.$('#google-check input[name=consent]:required:not(:checked)'))
    await page.$eval('#google-check form', form => {
      const fields = form.elements
      fields.name.value = 'Test'
      fields.business.value = 'Example'
      fields.city.value = 'Alwar'
      fields.phone.value = '9876543210'
      if (form.checkValidity() || !fields.consent.validity.valueMissing) throw Error('Expected consent to be required')
      form.requestSubmit()
    })
    assert.equal(calls.length, 0)
    await page.goto(base + 'contact/')
    await page.waitForSelector('#project-inquiry form')
    await fits('html')
    await fits('#project-inquiry form')
  }
  await page.setViewport({ width: 360, height: 800 })
  const contactForm = '#project-inquiry form'
  for (const optional of ['', 'Not sure yet', 'specified']) {
    await page.goto(base + 'contact/')
    await page.waitForSelector(contactForm)
    const before = calls.length
    const choices = await page.$eval(contactForm, (form, choice) => {
      const fields = form.elements
      fields.name.value = '  Example  '
      fields.country.value = 'India'
      fields.projectType.selectedIndex = 1
      for (const key of ['budget', 'timeline']) {
        if (fields[key].required || fields[key].value) throw Error(key + ' should be optional and blank')
        if (choice === 'specified') fields[key].selectedIndex = 1
        else fields[key].value = choice
        if (choice && !fields[key].value) throw Error('Missing choice for ' + key)
      }
      fields.email.value = 'sample@example.org'
      fields.details.value = 'A project description with enough detail.'
      if (!form.checkValidity()) throw Error('Expected valid project details')
      for (const key of ['name', 'country']) {
        const original = fields[key].value
        fields[key].value = '   '
        if (form.checkValidity()) throw Error('Accepted blank ' + key)
        fields[key].value = original
      }
      fields.email.value = 'sample@example'
      if (form.checkValidity()) throw Error('Accepted an incomplete email')
      fields.email.value = 'sample@example.org'
      fields.details.value = 'Short'.padEnd(30)
      form.requestSubmit()
      if (!fields.details.validity.customError) throw Error('Accepted a padded description')
      return [fields.budget.value, fields.timeline.value]
    }, optional)
    assert.equal(calls.length, before)
    await page.$eval(contactForm + ' textarea', el => { el.value = '' })
    await page.type(contactForm + ' textarea', 'Please design a website for our shop.')
    const send = () => click(contactForm + ' button[type=submit]')
    await send()
    await page.waitForSelector(contactForm + ' .contact-status.is-error')
    await send()
    await page.waitForSelector('#project-inquiry .px-form-success')
    assert.equal(calls.length, before + 2)
    assert.deepEqual(calls.at(-2), calls.at(-1))
    const { p_page, p_fields } = calls.at(-1)
    assert.equal(p_page, '/contact/')
    assert.equal(p_fields.name, 'Example')
    assert.equal(p_fields.email, 'sample@example.org')
    assert.equal(p_fields.message, 'Please design a website for our shop.')
    assert.deepEqual([p_fields.budget, p_fields.timeline], choices)
  }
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
