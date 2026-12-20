import { useState } from 'preact/hooks'

const india = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'})
export const day = value => india.format(new Date(value))
export const source = row => String(row.fields.source || '').trim() || row.page
export const money = amount => '₹' + Number(amount || 0).toLocaleString('en-IN')
export const active = row => !['Archived','Test'].includes(row.stage)
export const due = (row,today) => active(row) && !['Won','Lost'].includes(row.stage)
  && row.follow_up && row.follow_up <= today

function phoneOf(fields) {
  const digits = String(fields.phone || '').replace(/\D/g,'')
  return digits.length===10 ? '91'+digits : digits
}

export function duplicates(rows) {
  const contacts = new Map()
  const repeated = new Set()
  for (const row of rows) {
    const email = String(row.fields.email || '').trim().toLowerCase()
    const phone = phoneOf(row.fields)
    for (const key of [email && 'email:'+email, phone && 'phone:'+phone]) {
      if (!key) continue
      if (contacts.has(key)) repeated.add(contacts.get(key)).add(row.id)
      contacts.set(key,row.id)
    }
  }
  return repeated
}

export function Contacts({fields}) {
  const phone = phoneOf(fields)
  const email = String(fields.email || '').trim()
  return <nav className="contacts">
    {email && <a href={'mailto:'+encodeURIComponent(email).replace('%40','@')}>Email</a>}
    {phone && <><a href={'tel:+'+phone}>Call</a>
      <a href={'https://wa.me/'+phone} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
  </nav>
}

function cell(value) {
  let text = String(value ?? '')
  if (/^[\s\p{Cf}]*[=+@\-＝＋＠－]|^[ \t]*[\t\r\n]/u.test(text)) text = "'"+text
  return '"'+text.replaceAll('"','""')+'"'
}

export function downloadLeads(rows,today) {
  const extras = [...new Set(rows.flatMap(r=>Object.keys(r.fields)))].filter(k=>!['source','name','email','phone'].includes(k))
  const lines = [
    ['ID','Created','Name','Email','Phone','Source','Page','Stage','Amount (INR)','Follow-up','Notes',...extras],
    ...rows.map(r=>[r.id,r.created_at,r.fields.name,r.fields.email,r.fields.phone,source(r),r.page,r.stage,
      r.amount,r.follow_up,r.notes,...extras.map(k=>r.fields[k])])
  ]
  const csv = lines.map(line=>line.map(cell).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  link.download = 'leads-'+today+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

function totals(rows) {
  const won = rows.filter(r=>r.stage==='Won')
  return [rows.length,won.length,(rows.length ? 100*won.length/rows.length : 0).toFixed(1)+'%',
    money(won.reduce((sum,r)=>sum+(r.amount || 0),0))]
}

export function Report({rows}) {
  const groups = new Map()
  for (const row of rows) {
    const key = source(row)
    if (!groups.has(key)) groups.set(key,[])
    groups.get(key).push(row)
  }
  return <section className="card panel">
    <div className="metrics">{totals(rows).map((value,i)=><div key={i}>
      <small>{['Leads','Won','Conversion','Won revenue'][i]}</small><strong>{value}</strong>
    </div>)}</div>
    <details><summary>Source report</summary>
      <small>By creation date and source, excluding tests and archives. Conversion is wins divided by leads.</small>
      <div className="scroll"><table>
        <thead><tr>{['Source','Leads','Won','Conversion','Revenue'].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{[...groups].map(([key,list])=><tr key={key}><th>{key}</th>
          {totals(list).map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody>
      </table></div>
    </details>
  </section>
}

export function History({entries=[]}) {
  return <details className="history"><summary>History ({entries.length})</summary>
    {[...entries].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)).map((item,i)=>
      <div key={i}><small>{new Date(item.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</small>
        <div>{item.stage} · {money(item.amount)} · Follow-up {item.follow_up || '—'}</div>
        <p>{item.notes}</p>
      </div>)}
  </details>
}

export function ManualLead({client,logout,added,cancel}) {
  const [id] = useState(()=>crypto.randomUUID())
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const fields = Object.fromEntries([...values].map(([key,value])=>[key,value.trim()]))
    fields.source ||= 'Manual'
    if (!fields.name || !(fields.email || fields.phone))
      return setError('Enter a name and either email or phone.')
    if (Object.values(fields).join('').length>1000)
      return setError('Keep the combined details within 1,000 characters.')
    setBusy(true)
    try {
      const {data,error,status} = await client.rpc('owner_add_lead',{
        p_id:id,p_name:fields.name,p_email:fields.email,p_phone:fields.phone,p_source:fields.source
      })
      if (status===401 || status===403) return logout()
      if (error || !data) throw error
      added({id:data,fields,created_at:new Date().toISOString(),page:'/manual/',state:'accepted',
        attempts:0,stage:'New',revision:0,notes:'',amount:0,follow_up:null,history:[]})
    } catch {
      setError('Could not add lead. Check the details and retry.')
      setBusy(false)
    }
  }
  return <form className="card panel" onSubmit={submit}>
    <h2>Manual lead</h2>
    <p>Include an email or phone number. No email will be sent.</p>
    <fieldset disabled={busy}>
      <label>Name<input name="name" required /></label>
      <label>Source<input name="source" placeholder="Manual" /></label>
      <label>Email<input name="email" type="email" /></label>
      <label>Phone<input name="phone" type="tel" /></label>
      <button>{busy?'Adding…':'Save lead'}</button>
      <button type="button" className="secondary" onClick={cancel}>Cancel</button>
    </fieldset>
    <span role="alert">{error}</span>
  </form>
}
