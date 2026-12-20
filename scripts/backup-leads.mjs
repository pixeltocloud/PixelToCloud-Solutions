// Run on a trusted private host only. No credentials in commands, files or logs.
import { spawn } from 'node:child_process'
import { pipeline } from 'node:stream/promises'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'

const {PTC_BACKUP_BUCKET:bucket,PTC_AGE_RECIPIENT:recipient,PGHOST,PGDATABASE,PGUSER,PGSSLMODE}=process.env
if(!/^[a-z0-9][a-z0-9.-]{2,62}$/.test(bucket||'') || !/^age1[a-z0-9]{58}$/.test(recipient||'') ||
  !PGHOST || !PGDATABASE || !PGUSER || PGSSLMODE!=='verify-full'){
  throw Error('Missing backup configuration. See supabase/ENQUIRIES.md')
}
const key='private-leads/'+new Date().toISOString().replaceAll(':','-')+'-'+randomUUID()+'.dump.age'
const children=[]
function proc(exe,args,stdin,stdout){
  const child=spawn(exe,args,{stdio:[stdin,stdout,'ignore'],windowsHide:true})
  children.push(child)
  const ok=once(child,'close').then(([code])=>{if(code!==0) throw Error(exe+' failed')})
  return {child,ok}
}
try {
  const dump=proc('pg_dump',['--no-password','--format=custom','--no-owner','--no-acl','--table=ptc_private.enquiries'],'ignore','pipe')
  const age=proc('age',['-r',recipient],'pipe','pipe')
  const upload=proc('aws',['s3','cp','-','s3://'+bucket+'/'+key,'--only-show-errors'],'pipe','ignore')
  await Promise.all([dump.ok,age.ok,upload.ok,pipeline(dump.child.stdout,age.child.stdin),pipeline(age.child.stdout,upload.child.stdin)])
  // A separate completion marker distinguishes complete archives from interrupted uploads.
  const marker=proc('aws',['s3','cp','-','s3://'+bucket+'/'+key+'.complete','--only-show-errors'],'pipe','ignore')
  marker.child.stdin.end('OK')
  await marker.ok
  console.log('Uploaded encrypted lead archive',key)
} finally {
  for(const child of children) if(child.exitCode===null) child.kill()
}
