import { useState } from 'preact/hooks'
import { encryptBackup, openBackup } from './leadBackup.js'

function Code({verify}) {
  return <form onSubmit={e=>{e.preventDefault();verify(e.currentTarget.elements.code.value)}}>
    <label>Authenticator code<input name="code" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" required /></label>
    <button>Verify code</button>
  </form>
}

export function OwnerLogin({client,enter}) {
  const [msg,set]=useState('')
  const [factor,challenge]=useState(null)
  const [reset,recover]=useState(false)
  const [setup,register]=useState(false)
  const busy=msg==='Checking…'||msg==='Requesting code…'
  async function finish(data) {
    const totp=data.user?.factors?.find(f=>f.factor_type==='totp' && f.status==='verified')
    if(totp){challenge(totp.id);set('Enter the code from your authenticator.')}
    else enter(true)
  }
  async function verify(code) {
    try {
      const {error}=await client.auth.mfa.challengeAndVerify({factorId:factor,code})
      if(error) throw error
      enter(true)
    } catch {set('Code could not be verified. Try a fresh code.')}
  }
  async function login(event) {
    event.preventDefault()
    if(busy) return
    const form=event.currentTarget
    const email=form.elements.email.value.trim()
    const password=form.elements.password.value
    set('Checking…')
    try {
      if(setup) {
        if(email.toLowerCase()!=='pixeltocloud@gmail.com') return set('Use the designated business inbox.')
        if(password!==form.elements.repeat.value) return set('Passwords must match.')
        const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/leads/'}})
        if(error) return set('Could not start setup. Check email delivery or try signing in.')
        form.reset()
        register(false)
        return set('Check the business inbox for a confirmation message, then return here to sign in. If already registered, sign in or reset your password.')
      }
      if(reset) {
        if(password!==form.elements.repeat.value) return set('Passwords must match.')
        const result=await client.auth.verifyOtp({email,token:form.elements.token.value.trim(),type:'recovery'})
        if(result.error || !result.data.session) return set('Invalid or expired code. Check the latest email or request a new code.')
        const mfa=result.data.user.factors?.find(f=>f.status==='verified' && f.factor_type==='totp')
        if(mfa) {
          const verified=await client.auth.mfa.challengeAndVerify({factorId:mfa.id,code:form.elements.mfa.value.trim()})
          if(verified.error) throw verified.error
        }
        const update=await client.auth.updateUser({password})
        if(update.error) throw update.error
        form.reset()
        await client.auth.signOut({scope:'local'})
        recover(false)
        return set('Password updated. Sign in with your new password.')
      }
      const {data,error}=await client.auth.signInWithPassword({email,password})
      if(error) throw error
      form.reset()
      await finish(data)
    } catch {
      if(reset) await client.auth.signOut({scope:'local'}).catch(()=>{})
      set(reset?'Reset failed. Request a new code and check your authenticator.':'Check your credentials and connection.')
    }
  }
  async function request(event) {
    const form=event.currentTarget.form
    const input=form.elements.email
    if(!input.reportValidity()) return
    set('Requesting code…')
    try {
      const {error}=await client.auth.resetPasswordForEmail(input.value.trim())
      if(error) throw error
      if(!reset) form.elements.password.value=''
      else form.elements.token.value=''
      recover(true)
      set('Check your inbox for the latest PixelToCloud password reset code. Use at least 14 characters for your new password.')
    } catch {set('Unable to request a code. Check Supabase email settings or try later.')}
  }
  return <section className="card login">
    <small>PixelToCloud / Private</small><h1>Lead inbox</h1>
    {factor?<Code verify={verify}/>:<form onSubmit={login}>
      <label>Owner email<input name="email" type="email" autoComplete="username" readOnly={reset||busy} required/></label>
      {reset && <><label>Email recovery code<input name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" required/></label>
        <label>Authenticator code if enabled<input name="mfa" inputMode="numeric"/></label></>}
      <label>{reset||setup?'New password':'Password'}<input name="password" type="password" minLength={reset||setup?14:1}
        autoComplete={reset||setup?'new-password':'current-password'} required/></label>
      {(setup||reset) && <label>Repeat new password<input name="repeat" type="password" autoComplete="new-password" required/></label>}
      <button disabled={busy}>{setup?'Send confirmation':reset?'Set password':'Sign in'}</button>
      {!setup && <button type="button" onClick={request} disabled={busy}>{reset?'Resend code':'Forgot password?'}</button>}
      {!reset && <button type="button" onClick={e=>{e.currentTarget.form.reset();register(!setup);set('')}}>{setup?'Back to sign in':'First-time owner setup'}</button>}
      {reset && <button type="button" onClick={()=>location.reload()}>Cancel</button>}
    </form>}
    <p role="status">{msg}</p>
  </section>
}

export function Security({client,rows,ready}) {
  const [msg,set]=useState('')
  const [factor,show]=useState(null)
  async function enroll(){
    try {
      const {error,data}=await client.auth.mfa.listFactors()
      if(error) throw error
      if(data.totp.length) return set('Two-step verification is already on.')
      for(const old of data.all.filter(f=>f.factor_type==='totp' && f.status==='unverified'))
        await client.auth.mfa.unenroll({factorId:old.id})
      const result=await client.auth.mfa.enroll({factorType:'totp',issuer:'PixelToCloud'})
      if(result.error) throw result.error
      show(result.data)
      set('')
    } catch {set('Could not start enrollment. Check Supabase MFA settings.')}
  }
  async function verify(code) {
    try {
      const {error}=await client.auth.mfa.challengeAndVerify({factorId:factor.id,code})
      if(error) throw error
      show(null)
      set('Two-step verification enabled. Keep access to your authenticator.')
    } catch {set('Verification failed. Check the code and time.')}
  }
  async function backup(event) {
    event.preventDefault()
    const form=event.currentTarget
    const secret=form.elements.secret.value
    const file=form.elements.file.files[0]
    set('Checking backup…')
    try {
      if(!file && secret!==form.elements.confirmation.value) return set('Repeat the passphrase to confirm.')
      const blob=file || await encryptBackup(rows,secret)
      const saved=await openBackup(blob,secret)
      if(!file) {
        const link=document.createElement('a')
        link.href=URL.createObjectURL(blob)
        link.download='ptc-leads-'+new Date().toISOString().slice(0,10)+'.ptc'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),3000)
      }
      form.reset()
      set('Verified '+saved.rows.length+' records from '+saved.created+(file?'. No live changes.':'. Download requested.'))
    } catch {set('Backup failed. Check the file and passphrase.')}
  }
  return <details className="card panel"><summary>Account security and encrypted backups</summary>
    {factor?<><p>Add this setup key to your authenticator. Keep it private.</p><code>{factor.totp.secret}</code>
      <Code verify={verify}/></>:<button onClick={enroll}>Set up authenticator</button>}
    <p>Export all loaded leads, history and notes. Store the file separately and keep the passphrase in a password manager. A lost passphrase cannot be recovered.</p>
    <form onSubmit={backup}>
      <label>Passphrase (16+ characters)<input type="password" name="secret" autoComplete="new-password" minLength="16" required/></label>
      <label>Repeat for export<input type="password" name="confirmation" autoComplete="new-password"/></label>
      <label>Optional · select a .ptc file to verify instead of exporting<input type="file" name="file" accept=".ptc"/></label>
      <button disabled={!ready}>Export or verify backup</button>
    </form><p role="status">{msg}</p>
  </details>
}
