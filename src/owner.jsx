import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { createClient } from '@supabase/supabase-js'
import { contact } from './data/founders'
import './owner.css'

const client = createClient(new URL(contact.formEndpoint).origin, contact.publishableKey, {
  auth: { persistSession: false, detectSessionInUrl: false, storageKey: 'lead-owner' }
})
const stages = ['New','Contacted','Qualified','Proposal','Won','Lost','Test']
const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
const due = r => r.follow_up && r.follow_up <= today() && !['Won','Lost','Test'].includes(r.stage)
const options = list => list.map(s => <option key={s}>{s}</option>)

function Login({ enter }) {
  const [status,set] = useState('')
  async function login(event) {
    event.preventDefault()
    const form = event.currentTarget
    set('Signing in…')
    try {
      const {error} = await client.auth.signInWithPassword({
        email: form.elements.email.value.trim(), password: form.elements.password.value
      })
      if (error) throw error
      form.reset()
      enter(true)
    } catch {
      set('Sign-in failed. Check your credentials and connection.')
    }
  }
  return <form className="card login" onSubmit={login}>
    <small>PixelToCloud / Private</small><h1>Lead inbox</h1>
    <label>Owner email<input name="email" type="email" autoComplete="username" required /></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
    <button disabled={status==='Signing in…'}>Sign in</button><p role="status">{status}</p>
  </form>
}

function Lead({row, replace, logout}) {
  const [open,setOpen] = useState(false)
  const [msg,set] = useState('')
  const f = row.fields
  async function save(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const changes = {stage:values.get('stage'),notes:values.get('notes'),follow_up:values.get('follow') || null}
    set('Saving…')
    try {
      const {data,error,status} = await client.rpc('owner_update_lead',{
        p_id:row.id,p_revision:row.revision,p_stage:changes.stage,p_notes:changes.notes,p_follow_up:changes.follow_up
      })
      if (status===401 || status===403) return logout()
      if (error || !Number.isInteger(data)) throw error
      replace({...row,...changes,revision:data})
      set('Saved')
    } catch (e) {
      set(e?.code==='40001' ? 'Changed elsewhere. Copy your notes and refresh.' : 'Save failed. Try again.')
    }
  }
  return <article className="card">
    <button className="summary" aria-expanded={open} onClick={()=>setOpen(!open)}>
      <span><strong>{f.name || f.business || 'Enquiry'}</strong><br/>{f.company || f.business || f.phone}</span>
      <span>{row.page}<br/>{new Date(row.created_at).toLocaleString('en-IN')}</span>
      <span>{row.stage}<br/><b>{due(row) ? 'Due · ' : ''}{row.follow_up}</b></span>
      <span>{open?'Close':'Review →'}</span>
    </button>
    {open && <div className="detail">
      <section><small>Original enquiry</small>
        <dl>{Object.entries(f).filter(([,v])=>v).map(([k,v])=><div key={k}>
          <dt>{k.replace(/([A-Z])/g,' $1')}</dt><dd>{String(v)}</dd>
        </div>)}</dl>
        <p>Email · {row.state==='accepted'?'Provider accepted':row.state==='pending'?'Pending':'Needs review'} ({row.attempts} attempts)</p>
        <small>{row.id}</small>
      </section>
      <form onSubmit={save} onInput={()=>{if(msg==='Saved') set('')}}>
        <label>Stage<select name="stage" defaultValue={row.stage}>{options(stages)}</select></label>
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
  const real=rows.filter(r=>r.stage!=='Test')
  const visible=rows.filter(r=>(filter==='All leads'?r.stage!=='Test':
    filter==='Due'?due(r):filter==='Email issues'?r.state==='needs_review':filter===r.stage)
    && JSON.stringify([r.fields,r.notes,r.page,r.id]).toLowerCase().includes(search.toLowerCase().trim()))
  return <>
    <header><small>PixelToCloud / Private</small><button onClick={logout}>Sign out</button></header>
    <h1>Lead inbox</h1>
    <p>{real.length} leads · {real.filter(r=>r.stage==='New').length} new · {real.filter(due).length} due · {rows.filter(r=>r.state==='needs_review').length} email issues</p>
    <div className="bar">
      <input type="search" placeholder="Search leads and notes" aria-label="Search leads" onInput={e=>find(e.target.value)}/>
      <select aria-label="Filter leads" onChange={e=>choose(e.target.value)}>{options(['All leads','Due','Email issues',...stages])}</select>
      <button disabled={status==='Loading…'} onClick={()=>{set('Loading…');setRows([]);refresh(version+1)}}>Refresh</button>
    </div>
    <p role="status">{status || (!visible.length && 'No matching leads.')}</p>
    {visible.map(row=><Lead key={row.id} row={row} logout={logout}
      replace={next=>setRows(old=>old.map(r=>r.id===next.id?next:r))}/>)}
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
  return signed?<Inbox logout={logout}/>:<Login enter={enter}/>
}
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload()})
render(<App/>,document.getElementById('owner'))

