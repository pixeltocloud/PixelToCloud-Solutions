import assert from 'node:assert/strict'
import fs from 'node:fs'
import { preview } from 'vite'
import puppeteer from 'puppeteer-core'
import { Launcher } from 'chrome-launcher'
import { websiteGuarantee } from '../src/data/guarantee.js'

const urls = [...fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)]
for (const [, url] of urls) {
  const file = '.' + new URL(url).pathname.replace(/\/$/, '') + '/index.html'
  const html = fs.readFileSync(file, 'utf8')
  assert.match(html, /<h1[ >]/, file)
  if (['/', '/work/', '/about/', '/pricing/', '/schools/', '/faq/'].includes(new URL(url).pathname)) {
    assert.ok(html.includes(websiteGuarantee), 'Missing standard guarantee in ' + file)
  }
  if (new URL(url).pathname === '/schools/') {
    assert.match(html, /<link rel="canonical" href="https:\/\/pixeltocloud\.com\/schools\/"/)
    assert.match(html, /<h1[^>]*>[^<]*school/i)
  }
  assert.doesNotMatch(html, /quoted by AI assistants|launch within 7 days or your money back|websites go live within 7 days or your money back/i, file)
}
console.log('Static headings checked', urls.length)
const server = await preview({preview: {host: '127.0.0.1', port: 0}})
const base = server.resolvedUrls.local[0]
let browser
try {
  browser = await puppeteer.launch({executablePath: Launcher.getInstallations()[0], headless: true,
    args: process.env.GITHUB_ACTIONS ? ['--no-sandbox'] : []})
  const p = await browser.newPage()
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  let last, calls = 0
  const references = []
  await p.setRequestInterception(true)
  p.on('request', r => {
    if (r.url().startsWith(base) || r.url().startsWith('data:')) return r.continue()
    if (r.url().endsWith('/rest/v1/rpc/submit_enquiry')) {
      const headers = {'access-control-allow-origin':'*','access-control-allow-headers':'content-type,apikey'}
      if (r.method() === 'OPTIONS') return r.respond({headers, status:204})
      const data = JSON.parse(r.postData())
      last=data
      references.push(data.p_id)
      calls++
      return r.respond({headers, contentType:'application/json',body:JSON.stringify(calls === 1 ? null : data.p_id)})
    }
    return r.abort()
  })
  // Exercise the public analytics handlers with all external connections blocked.
  await p.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator,'webdriver',{get:()=>false})
    window.events = []
    window.addEventListener('load', () => {
      window.gtag = (...args) => window.events.push(args)
    })
  })
  const open = async route => {
    await p.goto(base + route)
    await p.waitForSelector('main h1')
    await p.evaluate(()=>document.fonts.ready)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth > innerWidth + 1),false,route+' overflow')
  }
  for (const width of [360, 768, 1366]) {
    await p.setViewport({width,height:850})
    for (const route of ['', 'clinics/', 'manufacturers/', 'ca-firms/', 'locations/alwar/', 'pricing/', 'contact/', 'start-project/', 'work/', 'celebrations/']) {
      await open(route)
      if (!route) {
        const links = await p.$$eval('main a[href^="/"]', els=>els.map(a=>a.pathname))
        for (const link of links) assert.ok(fs.existsSync('.'+link.replace(/\/$/,'')+'/index.html'),link)
        assert.equal(await p.$$eval('.px-work img',async imgs=>{
          await Promise.all(imgs.map(i=>{i.loading='eager';return i.decode()}))
          return imgs.length
        }),6)
        await p.click('.px-hero a[href="#google-check"]')
        await p.waitForFunction(()=>document.querySelector('#google-check').getBoundingClientRect().top < 160)
      }
    }
    console.log('Layout and navigation passed',width)
  }
  await open('')
  await p.evaluate(()=>{window.gtag=(...args)=>window.events.push(args)})
  await p.click('.px-hero a[href="#google-check"]')
  const button = '#google-check button[type=submit]'
  await p.click(button)
  assert.equal(calls,0)
  for(const [name,value] of Object.entries({business:'Example',city:'Test',name:'Sample',phone:'abcd'})) await p.type('#google-check [name='+name+']',value)
  await p.click('#google-check [name=consent]')
  await p.click(button)
  await p.waitForSelector('#google-check .is-error')
  assert.equal(calls,0)
  for (const key of ['name','city']) {
    await p.evaluate(key=>{
      const form = document.querySelector('#google-check form')
      const input = form.elements[key]
      input.removeAttribute('name')
      form.elements.phone.value = '1234567890'
      form.requestSubmit()
      input.name = key
    },key)
    assert.equal(calls,0)
  }
  await p.focus('#google-check [name=phone]')
  await p.keyboard.press('Home')
  await p.keyboard.down('Shift')
  await p.keyboard.press('End')
  await p.keyboard.up('Shift')
  await p.type('#google-check [name=phone]','1234567890')
  await p.$eval(button, el=>el.click())
  await p.waitForFunction(()=>document.querySelector('#google-check').innerText.includes('could not be confirmed')).catch(async e=>{
    console.log(calls, errors, await p.$eval('#google-check', el=>el.innerText))
    throw e
  })
  assert.equal(calls,1)
  assert.equal(await p.$$eval('#google-check .is-error a', links=>links.length),2)
  assert.equal(await p.evaluate(()=>window.events.filter(e=>e[1]==='lead_delivery_error').length),1)
  assert.equal(await p.evaluate(()=>window.events.some(e=>e[1]==='generate_lead')),false)
  await p.$eval(button, el=>el.click())
  await p.waitForFunction(()=>document.querySelector('#google-check').innerText.includes('Thank you'))
  assert.equal(calls,2)
  assert.ok(references[0])
  assert.equal(references[0],references[1])
  const events = await p.evaluate(()=>window.events)
  assert.equal(events.filter(e=>e[1]==='generate_lead').length,1)
  assert.ok(events.some(e=>e[1]==='contact_click'))
  assert.ok(!JSON.stringify(events).includes('1234567890'))
  await p.evaluate(()=>localStorage.setItem('ptc-analytics','off'))
  await p.click('.px-hero a[href="#google-check"]')
  assert.equal(await p.evaluate(()=>window.events.length),events.length)
  assert.deepEqual(errors,[])
  console.log('Validation, rejection, retry, success, tracking and opt-out passed')
  // Exercise all public form placements, with delivery intercepted before leaving Chrome.
  const routes=['','clinics','restaurants','shops','ca-firms','coaching','schools','hotels','real-estate','manufacturers','contact','start-project']
  for(const route of routes){
    const before=calls
    await open((route?route+'/':'')+'?utm_source=google')
    await p.evaluate(()=>{localStorage.removeItem('ptc-analytics')})
    await p.reload()
    if(route==='start-project'){
      const next=()=>p.click('.ag-form button.ag-btn-solid')
      await p.waitForSelector('input[name=need]')
      await p.$eval('input[name=need]',el=>el.click())
      await next()
      await p.type('.ag-form label:first-of-type input','Mock Ltd')
      await p.type('.ag-form label:nth-of-type(2) input','Design')
      await next()
      await p.type('.ag-form textarea','Please build a professional business website.')
      await next()
      await p.$$eval('.ag-form select',els=>els.forEach(el=>{
        el.selectedIndex=1; el.dispatchEvent(new Event('change',{bubbles:true}))
      }))
      await next()
      await p.type('.ag-form input[autocomplete=name]','Mock Client')
      await p.type('.ag-form input[type=email]','mock@example.org')
      await next()
      await next()
    } else {
      const selector=route==='contact'?'form.contact-form':'#google-check form'
      await p.waitForSelector(selector)
      await p.$eval(selector,form=>{
        const values={business:'Mock company',city:'Delhi',name:'Mock Client',phone:'9876543210',
          email:'mock@example.org',country:'India',details:'Please create a professional new website.'}
        for(const [key,value] of Object.entries(values)) if(form.elements[key]) form.elements[key].value=value
        for(const el of form.querySelectorAll('select[required]')) el.selectedIndex=1
        if(form.elements.consent) form.elements.consent.checked=true
        form.requestSubmit()
      })
    }
    await p.waitForSelector('.px-form-success')
    assert.equal(calls,before+1,route)
    assert.equal(last.p_page,route?'/'+route+'/':'/')
    assert.equal(last.p_fields.name,'Mock Client')
    assert.equal(last.p_fields.source,'google')
  }
  console.log('12 form locations passed with mocked database responses')
  const owner = await browser.newPage()
  owner.setDefaultTimeout(8000)
  owner.on('pageerror',e=>errors.push(e.message))
  await owner.setViewport({width:375,height:750})
  await owner.setRequestInterception(true)
  const lead = {id:'test',stage:'New',revision:0,fields:{name:'Sample lead'},notes:'Draft',created_at:new Date().toISOString(),state:'accepted',attempts:1,page:'/contact/'}
  let update
  owner.on('request',r=>{
    if(r.url().startsWith(base)) return r.continue()
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
    if(r.method()==='OPTIONS') return r.respond({headers,status:204})
    const path=new URL(r.url()).pathname
    let result
    if(path.endsWith('/token')) result={access_token:'mock',refresh_token:'mock',expires_in:3600,user:{id:'owner'}}
    else if(path.endsWith('/owner_leads')) result=[lead]
    else if(path.endsWith('/owner_update_lead')) {update=JSON.parse(r.postData());result=1}
    else if(path.endsWith('/logout')) result={}
    else return r.abort()
    return r.respond({headers,contentType:'application/json',body:JSON.stringify(result)})
  })
  await owner.goto(base+'leads/')
  await owner.waitForSelector('[name=email]')
  await owner.type('[name=email]','owner@example.com')
  await owner.type('[name=password]','mock')
  await owner.click('button')
  await owner.waitForSelector('.summary')
  await owner.click('.summary')
  assert.equal(await owner.$eval('textarea',el=>el.value),'Draft')
  await owner.select('[name=stage]','Qualified')
  await owner.type('textarea',' notes')
  await owner.click('form button')
  await owner.waitForFunction(()=>document.body.innerText.includes('Saved'))
  assert.equal(update.p_stage,'Qualified')
  assert.ok(update.p_notes.includes('notes'))
  assert.equal(update.p_revision,0)
  assert.ok(await owner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await owner.type('[type=search]','unmatched')
  await owner.waitForFunction(()=>!document.querySelector('.summary'))
  await owner.click('header button')
  await owner.waitForSelector('[name=password]')
  assert.deepEqual(errors,[])
  console.log('Owner inbox mock login, review, update, search, mobile width and logout passed')
} finally {
  await browser?.close()
  await server.close()
}
