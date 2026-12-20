// Browser-only encrypted export. Never transmit passphrases or plaintext.
const utf8 = new TextEncoder()
async function derive(password, salt) {
  if (password.length < 16) throw Error('Use at least 16 characters.')
  const material = await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},
    material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function encryptBackup(rows,password) {
  const salt=crypto.getRandomValues(new Uint8Array(16))
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const bytes=utf8.encode(JSON.stringify({version:1,created:new Date().toISOString(),rows}))
  const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(password,salt),bytes)
  return new Blob([salt,iv,body],{type:'application/octet-stream'})
}
export async function openBackup(file,password) {
  const buffer=await file.arrayBuffer()
  const key=await derive(password,buffer.slice(0,16))
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:buffer.slice(16,28)},key,buffer.slice(28))
  const data=JSON.parse(new TextDecoder().decode(bytes))
  if(data.version!==1 || !Array.isArray(data.rows)) throw Error('Unknown backup')
  return data
}
