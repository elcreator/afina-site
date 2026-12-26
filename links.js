import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const read=f=>readFileSync(f,'utf8')
const sources=JSON.parse(read('data/sources.json'))
const pages=['dist/index.html','dist/uk/index.html'].filter(existsSync)
const urls=[...new Set(pages.flatMap(f=>[...read(f).matchAll(/(?:<a [^>]*href=|"license":)"(https:[^"]+)"/g)].map(m=>m[1])))]
assert.ok(urls.length,'Build the site before checking links')
const clones=process.env.AUDIT_ROOT
if(clones) for(const [name,source] of Object.entries(sources)){
 if(!source.composer) continue
 const manifest=JSON.parse(read(join(clones,name,'composer.json')))
 assert.equal(manifest.name,source.composer)
 assert.equal(manifest.license,source.license)
 assert.equal(manifest.require.php,'^8.3')
 assert.equal(manifest.require['evolution-cms/evolution'],'^3.5.9')
}
let local=0
for(const url of urls){
 const {hostname,pathname}=new URL(url)
 const [,owner,name,kind,sha,...parts]=pathname.split('/')
 if(hostname==='github.com'&&owner==='elcreator'){
  assert.ok(Object.hasOwn(sources,name))
  if(kind==='blob'){
   assert.equal(sha,'main')
   if(clones){
    const file=join(clones,name,...parts)
    assert.ok(existsSync(file),file)
    local++
   }
  }
 }else if(hostname==='github.com'&&owner==='Seiger'&&name==='sCommerce'){
  assert.equal(pathname,'/Seiger/sCommerce')
 }else if(hostname==='github.com'&&owner==='evolution-cms'&&name==='evolution'){
  assert.equal(pathname,'/evolution-cms/evolution')
 }else if(hostname==='evo.im'){
  assert.ok(['/','/team.html'].includes(pathname))
 }else if(hostname==='packagist.org'){
  assert.equal(owner,'packages')
  assert.ok(Object.values(sources).some(s=>s.composer===name+'/'+kind))
 }else if(hostname==='raw.githubusercontent.com'){
  assert.equal(name,'videoassets')
  if(clones) assert.ok(read(join(clones,'evo-shop-demo/docs/videos.md')).includes(url))
 }else assert.equal(url,'https://github.com/topics/evolution-cms-afina')
}
console.log(urls.length,'unique external links,',local,'source files verified on disk')
if(!process.argv.includes('--offline')){
 const queue=[...urls],failures=[]
 async function worker(){
  while(queue.length){
   const url=queue.shift()
   try{
    let res=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(12000)})
    if(!res.ok){
     res=await fetch(url,{headers:{Range:'bytes=0-63'},signal:AbortSignal.timeout(12000)})
     await res.body?.cancel()
    }
    if(!res.ok) throw Error(String(res.status))
    if(new URL(url).hostname==='packagist.org' && res.url!==url) throw Error('Package redirected to '+res.url)
   }catch(e){failures.push([url,e.message])}
  }
 }
 await Promise.all([worker(),worker(),worker()])
 if(failures.length){
  for(const [url,msg] of failures) console.error(msg,url)
  console.error(failures.length,'external links could not be verified')
  process.exitCode=1
 }
}
