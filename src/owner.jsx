import { OwnerLogin, Security } from './OwnerSecurity'
import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { createClient } from '@supabase/supabase-js'
import { contact } from './data/founders'
import './owner.css'
import { active, Contacts, day, downloadLeads, due, duplicates, History, ManualLead, Report, source } from './OwnerTools'

// This dashboard uses explicit sign-in and typed codes, never URL sessions.
if (location.hash) history.replaceState(null,'',location.pathname+location.search)
const client = createClient(new URL(contact.formEndpoint).origin, contact.publishableKey, {
  auth: { persistSession: false, detectSessionInUrl: false, storageKey: 'lead-owner' }
})
const stages = ['New','Contacted','Qualified','Proposal','Won','Lost','Test','Archived']
const options = list => list.map(s => <option key={s}>{s}</option>)

function Lead({row, replace, logout, today, duplicate}) {
  const [open,setOpen] = useState(false)
  const [msg,set] = useState('')
  const f = row.fields
  async function confirmDelivery() {
    if(!window.confirm('Only continue if you found this exact reference in Gmail. Mark delivery confirmed?')) return
    try {
      const {data,error}=await client.rpc('owner_confirm_mail',{p_id:row.id})
      if(error || data!==true) throw error
      replace({...row,state:'accepted'})
    } catch {set('Unable to confirm. Refresh and check the current status.')}
  }
  async function save(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const changes = {stage:values.get('stage'),notes:values.get('notes'),follow_up:values.get('follow') || null,
      amount:Number(values.get('amount'))}
    set('Saving…')
    try {
      const {data,error,status} = await client.rpc('owner_update_lead',{
        p_id:row.id,p_revision:row.revision,p_stage:changes.stage,p_notes:changes.notes,p_follow_up:changes.follow_up,
        p_amount:changes.amount
      })
      if (status===401 || status===403) return logout()
      if (error || !Number.isInteger(data)) throw error
      replace({...row,...changes,revision:data,history:[...(row.history || []),{...changes,at:new Date().toISOString()}]})
      set('Saved')
    } catch (e) {
      set(e?.code==='40001' ? 'Changed elsewhere. Copy your notes and refresh.' : 'Save failed. Try again.')
    }
  }
  return <article className="card">
    <button className="summary" aria-expanded={open} onClick={()=>setOpen(!open)}>
      <span><strong>{f.name || f.business || 'Enquiry'}</strong><br/>{f.company || f.business || f.phone}</span>
      <span>{source(row)}<br/>{new Date(row.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</span>
      <span>{row.stage}{duplicate && <b> · Possible duplicate</b>}<br/>
        <b>{due(row,today) ? (row.follow_up<today?'Overdue · ':'Due today · '):''}{row.follow_up}</b></span>
      <span>{open?'Close':'Review →'}</span>
    </button>
    {open && <div className="detail">
      <section><small>Original enquiry · {row.page}</small>
        <Contacts fields={f}/>
        <dl>{Object.entries(f).filter(([,v])=>v).map(([k,v])=><div key={k}>
          <dt>{k.replace(/([A-Z])/g,' $1')}</dt><dd>{String(v)}</dd>
        </div>)}</dl>
        {row.page==='/manual/' ? <p>Manual lead · No email sent</p> :
          <p>Email · {row.state==='accepted'?'Acknowledged or confirmed':row.state==='pending'?'Pending':'Needs review'} ({row.attempts} attempts)</p>}
        <small>{row.id}</small>
        {row.state==='needs_review' && <div>
          <p>Search Gmail including Spam for this reference before considering a resend.</p>
          <button className="secondary" type="button" onClick={confirmDelivery}>I found this email</button>
        </div>}
        <History entries={row.history || []}/>
      </section>
      <form onSubmit={save} onInput={()=>{if(msg==='Saved') set('')}}>
        <label>Stage<select name="stage" defaultValue={row.stage}>{options(stages)}</select></label>
        <label>Amount (₹)<input name="amount" type="number" min="0" max="2147483647" step="1" defaultValue={row.amount ?? 0}/></label>
        <label>Follow-up date (India)<input type="date" name="follow" defaultValue={row.follow_up || ''} /></label>
        <label>Private notes<textarea name="notes" rows="6" maxLength="4000" defaultValue={row.notes}/></label>
        <button disabled={msg==='Saving…'}>Save changes</button> <span role="status">{msg}</span>
      </form>
    </div>}
  </article>
}

function Inbox({logout}) {
  const [rows,setRows] = useState([])
  const [status,set] = useState('Loading…')
  const [filter,choose] = useState('All leads')
  const [search,find] = useState('')
  const [version,refresh] = useState(0)
  const [manual,showManual] = useState(false)
  const [channel,setChannel] = useState('')
  const [from,setFrom] = useState('')
  const [to,setTo] = useState('')
  const [today,setToday] = useState(()=>day(Date.now()))
  useEffect(()=>{
    const timer = setInterval(()=>setToday(day(Date.now())),60000)
    return ()=>clearInterval(timer)
  },[])
  useEffect(()=>{
    let active=true
    async function load() {
      const all=[]
      try {
        while(active) {
          const last=all.at(-1)
          const {data,error,status}=await client.rpc('owner_leads',last?{p_before:last.created_at,p_cursor:last.id}:{})
          if (!active) return
          if (status===401 || status===403) return logout()
          if (error) throw error
          all.push(...data)
          if (data.length<100) break
        }
        if(active){setRows(all); set('')}
      } catch { if(active) set('Unable to load leads. Refresh to retry.') }
    }
    load()
    return ()=>{active=false}
  },[version,logout])
  function reset(stage='All leads') {
    setFrom(''); setTo(''); setChannel(''); find(''); choose(stage)
  }
  const real=rows.filter(active)
  const reminders=real.filter(r=>due(r,today))
  const repeated=duplicates(real)
  const sources=[...new Set(rows.map(source))].sort()
  const scoped=rows.filter(r=>(!channel || channel===source(r)) &&
    (!from || day(r.created_at)>=from) && (!to || day(r.created_at)<=to))
  const visible=scoped.filter(r=>(filter==='All leads'?active(r):
    filter==='Due'?due(r,today):filter==='Duplicates'?repeated.has(r.id):
    filter==='Email issues'?active(r) && r.state==='needs_review':filter===r.stage)
    && JSON.stringify([r.fields,r.notes,r.page,r.id]).toLowerCase().includes(search.toLowerCase().trim()))
  if (filter==='Due') visible.sort((a,b)=>a.follow_up.localeCompare(b.follow_up))
  return <>
    <header><small>PixelToCloud / Private</small><button onClick={logout}>Sign out</button></header>
    <h1>Lead inbox</h1>
    <div className="daily">
      <div><strong>Daily summary · {today} IST</strong><br/>
        {real.filter(r=>day(r.created_at)===today).length} received today · {real.filter(r=>r.stage==='New').length} new · {real.filter(r=>r.state==='needs_review').length} email issues
      </div>
      <button onClick={()=>reset('Due')}>{reminders.filter(r=>r.follow_up===today).length} due today · {reminders.filter(r=>r.follow_up<today).length} overdue</button>
    </div>
    <div className="filters">
      <label>Source<select value={channel} onChange={e=>setChannel(e.target.value)}><option value="">All sources</option>{options(sources)}</select></label>
      <label>Created from (IST)<input type="date" value={from} onInput={e=>setFrom(e.target.value)}/></label>
      <label>Through (IST)<input type="date" value={to} onInput={e=>setTo(e.target.value)}/></label>
      <button className="secondary" onClick={()=>reset()}>Clear filters</button>
    </div>
    {from && to && from>to && <p role="alert">Start date must be on or before the end date.</p>}
    <Report rows={scoped.filter(active)}/>
    <div className="bar">
      <input type="search" value={search} placeholder="Search leads and notes" aria-label="Search leads" onInput={e=>find(e.target.value)}/>
      <select aria-label="Filter leads" value={filter} onChange={e=>choose(e.target.value)}>{options(['All leads','Due','Duplicates','Email issues',...stages])}</select>
      <button disabled={status==='Loading…' || manual} onClick={()=>{set('Loading…');setRows([]);refresh(version+1)}}>Refresh</button>
      <button disabled={!!status || manual} onClick={()=>showManual(true)}>Add lead</button>
      <button className="secondary" disabled={!visible.length} onClick={()=>downloadLeads(visible,today)}>Export CSV ({visible.length})</button>
    </div>
    {manual && <ManualLead client={client} logout={logout} cancel={()=>showManual(false)} added={row=>{
      setRows(old=>[row,...old.filter(r=>r.id!==row.id)])
      showManual(false)
      reset()
    }}/>}
    <p role="status">{status || (!visible.length && 'No matching leads.')}</p>
    {visible.map(row=><Lead key={row.id} row={row} logout={logout} today={today} duplicate={repeated.has(row.id)}
      replace={next=>setRows(old=>old.map(r=>r.id===next.id?next:r))}/>)}
    <Security client={client} rows={rows} ready={!status}/>
  </>
}

function logout() {
  render(null,document.getElementById('owner'))
  client.auth.signOut({scope:'local'}).finally(()=>location.reload())
}

function App(){
  const [signed,enter]=useState(false)
  useEffect(()=>{
    const {data}=client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT') enter(false)})
    return ()=>data.subscription.unsubscribe()
  },[])
  return signed?<Inbox logout={logout}/>:<OwnerLogin client={client} enter={enter}/>
}
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload()})
render(<App/>,document.getElementById('owner'))
