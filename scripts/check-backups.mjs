import assert from 'node:assert/strict'
import {encryptBackup,openBackup} from '../src/leadBackup.js'
const data=[{name:'परीक्षण',notes:'synthetic private data',history:[{amount:4500}]}]
const key='QA-only passphrase '+crypto.randomUUID()
const file=await encryptBackup(data,key)
assert.deepEqual((await openBackup(file,key)).rows,data)
assert.ok(!(await file.text()).includes(data[0].notes))
await assert.rejects(openBackup(file,key+'x'))
await assert.rejects(openBackup(file.slice(0,file.size-1),key))
await assert.rejects(encryptBackup(data,'short'))
console.log('Backup round trip, wrong password, truncation and minimum length passed')
