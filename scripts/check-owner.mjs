import assert from 'node:assert/strict'
import { preview } from 'vite'
import puppeteer from 'puppeteer-core'
import { Launcher } from 'chrome-launcher'

const server=await preview({preview:{host:'127.0.0.1',port:0}})
const base = server.resolvedUrls.local[0]
let browser
try {
  browser = await puppeteer.launch({executablePath:Launcher.getInstallations()[0],headless:true,
    args:process.env.GITHUB_ACTIONS?['--no-sandbox']:[]})
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  await page.setViewport({width:375,height:750})
  const errors = []
  page.on('pageerror',e=>{errors.push(e.message); console.error(e.message)})
  const now = new Date().toISOString()
  const lead = {id:'one',stage:'New',revision:0,notes:'Draft',amount:0,created_at:now,
    page:'/contact/',state:'accepted',attempts:1,follow_up:'2020-01-01',
    fields:{name:'  =1+1',email:'a@example.com',phone:'+91 9876543210',source:'Referral',message:'@bad,"quote"'},
    history:[{at:now,stage:'New',notes:'First note',amount:0,follow_up:null}]}
  const rows = [lead,{...lead,id:'two',stage:'Won',amount:500,created_at:'2022-01-01T00:00:00Z',
    fields:{name:'Two',email:'A@example.com',source:'Web'}}]
  let signup,update,added,mfa=false,verified=false
  let recoveryAttempts=0,changed=false
  await page.setRequestInterception(true)
  page.on('request',r=>{
    if (r.url().startsWith(base) || r.url().startsWith('data:')) return r.continue()
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PUT'}
    if (r.method()==='OPTIONS') return r.respond({headers,status:204})
    const path = new URL(r.url()).pathname
    let result
    if (path.endsWith('/token')) result={access_token:'mock',refresh_token:'mock',expires_in:3600,user:{id:'owner',factors:mfa?[{id:'factor',factor_type:'totp',status:'verified'}]:[]}}
    else if (path.endsWith('/owner_leads')) {assert.ok(!mfa || verified);result=rows}
    else if(path.endsWith('/signup')) {signup=JSON.parse(r.postData()).email;result={id:'mock-owner'}}
    else if(path.endsWith('/recover')) result={}
    else if(path.endsWith('/challenge')) result={id:'challenge'}
    else if(path.endsWith('/verify') && JSON.parse(r.postData()).type==='recovery'){
      recoveryAttempts++
      if(JSON.parse(r.postData()).token!=='12345678')
        return r.respond({headers,status:403,contentType:'application/json',body:'{"message":"expired"}'})
      result={access_token:'mock',refresh_token:'mock',expires_in:3600,user:{id:'owner'}}
    }
    else if(path.endsWith('/user') && r.method()==='PUT'){
      changed=JSON.parse(r.postData()).password==='mock-reset-password'
      result={id:'owner'}
    }
    else if(path.endsWith('/verify')) {
      assert.equal(JSON.parse(r.postData()).code,'123456')
      verified=true
      result={access_token:'mock',refresh_token:'mock',expires_in:3600,user:{id:'owner'}}
    }
    else if (path.endsWith('/owner_update_lead')) {update=JSON.parse(r.postData()); result=1}
    else if (path.endsWith('/owner_add_lead')) {added=JSON.parse(r.postData()); result=added.p_id}
    else if (path.endsWith('/logout')) result={}
    else { errors.push(path); return r.abort() }
    return r.respond({headers,contentType:'application/json',body:JSON.stringify(result)})
  })
  await page.goto(base+'leads/#access_token=fake&refresh_token=fake')
  await page.waitForSelector('[name=email]')
  assert.equal(new URL(page.url()).hash,'')
  await page.type('[name=email]','owner@example.com')
  await page.type('[name=password]','mock')
  await page.click('button')
  await page.waitForSelector('.summary')
  const count = n=>page.waitForFunction(n=>document.querySelectorAll('.summary').length===n,{},n)
  const filter = value=>page.select('[aria-label="Filter leads"]',value)
  const content = selector=>page.$eval(selector,e=>e.textContent)
  assert.match(await content('.metrics'),/50.0%.*₹500/)
  assert.match(await content('.daily'),/1 received today.*1 overdue/)
  await page.click('.panel summary')
  assert.match(await content('tbody'),/Web.*100.0%.*₹500/)
  await filter('Duplicates')
  await count(2)
  await page.click('.daily button')
  await count(1)
  await page.click('.filters button')
  await page.select('.filters select','Referral')
  await count(1)
  const csv = await page.evaluate(async()=>{
    let file
    URL.createObjectURL = blob=>{file=blob; return 'blob:mock'}
    HTMLAnchorElement.prototype.click = ()=>{}
    document.querySelector('.bar .secondary').click()
    return file.text()
  })
  assert.ok(csv.includes("'  =1+1") && csv.includes("'@bad,\"\"quote\"\"") && !csv.includes('Two'))
  await page.click('.filters button')
  await page.$$eval('.filters input',inputs=>inputs.forEach(input=>{
    input.value='2022-01-01'
    input.dispatchEvent(new Event('input',{bubbles:true}))
  }))
  await count(1)
  assert.match(await content('.summary'),/Two/)
  await page.click('.filters button')
  await count(2)
  await page.click('.summary')
  assert.deepEqual(await page.$$eval('.contacts a',links=>links.map(a=>a.href)),
    ['mailto:a@example.com','tel:+919876543210','https://wa.me/919876543210'])
  assert.match(await content('.history'),/First note/)
  assert.equal(await page.$eval('textarea',e=>e.value),'Draft')
  await page.select('[name=stage]','Won')
  await page.$eval('[name=amount]',e=>{e.value='1250'})
  await page.type('textarea',' notes')
  await page.click('form button')
  await page.waitForFunction(()=>document.body.innerText.includes('Saved'))
  assert.equal(update.p_amount,1250)
  assert.equal(update.p_revision,0)
  assert.ok(update.p_notes.includes('notes'))
  assert.match(await content('.metrics'),/₹1,750/)
  assert.match(await content('.history'),/History \(2\)/)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.select('[name=stage]','Archived')
  await page.click('form button')
  await count(1)
  await filter('Archived')
  await page.waitForFunction(()=>document.querySelector('.summary')?.textContent.includes('Archived'))
  await page.click('.bar button:nth-of-type(2)')
  await page.type('[name=name]','Manual')
  await page.type('[name=source]','Event')
  await page.type('[name=phone]','9876543210')
  await page.click('fieldset button')
  await count(2)
  assert.match(added.p_id,/^[a-f0-9-]{36}$/)
  assert.equal(added.p_source,'Event')
  await page.click('.summary')
  assert.match(await content('.detail'),/No email sent/)
  await page.type('[type=search]','unmatched')
  await count(0)
  await page.click('header button')
  await page.waitForSelector('[name=password]')
  await page.type('[name=email]','owner@example.com')
  await page.click('button[type=button]')
  await page.waitForSelector('[name=token]')
  await page.type('[name=token]','11111111')
  await page.type('[name=password]','mock-reset-password')
  await page.type('[name=repeat]','mock-reset-passwor')
  await page.click('form button')
  await page.waitForFunction(()=>document.body.innerText.includes('Passwords must match'))
  assert.equal(recoveryAttempts,0)
  await page.type('[name=repeat]','d')
  await page.click('form button')
  await page.waitForFunction(()=>document.body.innerText.includes('Invalid or expired'))
  assert.equal(changed,false)
  await page.click('button[type=button]')
  await page.waitForFunction(()=>!document.querySelector('[name=token]').value)
  await page.type('[name=token]','12345678')
  await page.click('form button')
  await page.waitForFunction(()=>document.body.innerText.includes('Password updated'))
  assert.equal(changed,true)
  assert.equal(recoveryAttempts,2)
  assert.equal(await page.$('.summary'),null)
  await page.reload()
  await page.waitForSelector('[name=email]')
  await page.click('form button:last-of-type')
  await page.type('[name=email]','pixeltocloud@gmail.com')
  await page.type('[name=password]','mock-only-password')
  await page.type('[name=repeat]','mock-only-password')
  await page.click('form button')
  await page.waitForFunction(()=>document.body.innerText.includes('Check the business inbox'))
  assert.equal(signup,'pixeltocloud@gmail.com')
  await page.reload()
  mfa=true
  await page.waitForSelector('[name=email]')
  await page.type('[name=email]','owner@example.com')
  await page.type('[name=password]','mock')
  await page.click('button')
  await page.waitForSelector('[name=code]')
  assert.equal(await page.$('.summary'),null)
  await page.type('[name=code]','123456')
  await page.click('button')
  await page.waitForSelector('.summary')
  assert.equal(verified,true)
  assert.deepEqual(errors,[])
  console.log('Owner dashboard checks passed')
} finally {
  await browser?.close()
  await server.close()
}
