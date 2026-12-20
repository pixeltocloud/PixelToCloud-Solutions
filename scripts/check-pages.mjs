import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'

const urls = [...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
const bad=new Set()
let links=0, graphs=0
for(const url of urls){
  const file='.'+new URL(url).pathname.replace(/\/$/,'')+'/index.html'
  const html=fs.readFileSync(file,'utf8')
  const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  if(canonical!==url) bad.add(file+' canonical '+canonical+' expected '+url)
  for(const match of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)){
    JSON.parse(match[1]);graphs++
  }
  for(const [,href] of html.matchAll(/<(?:a|img|script)\s[^>]*?(?:href|src)="(\/[^"]*)"/g)){
    const target=new URL(href,url)
    if(target.origin!==new URL(url).origin)continue
    const local=path.join('.',decodeURIComponent(target.pathname))
    if(!fs.existsSync(local) || (fs.statSync(local).isDirectory() && !fs.existsSync(path.join(local,'index.html'))))
      bad.add(target.pathname+' on '+file)
    links++
  }
}
console.log(urls.length,'pages',links,'local references',graphs,'structured data blocks',bad.size,'issues')
console.log([...bad].slice(0,8))
assert.equal(bad.size,0)
