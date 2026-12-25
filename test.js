import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {collect,refresh} from './sync.js'

const json=file=>JSON.parse(readFileSync(file))
const catalog=json('data/catalog.json')
const sources=json('data/sources.json')
const en=json('locales/en.json')
const names=Object.keys(catalog)
const shape=value=>typeof value==='string'?typeof value:Object.fromEntries(Object.entries(value).map(([k,v])=>[k,shape(v)]))
test('catalog coverage, matrix and evidence',()=>{
 for(const data of [sources,en.packages,json('data/metadata.json').repos]) assert.deepEqual(Object.keys(data).sort(),[...names].sort())
 for(const n of names){
  const c=catalog[n]
  assert.ok(c.group in en.groups)
  const caps=[...c.yes||[],...c.partial||[],...c.no||[]]
  assert.equal(new Set(caps).size,caps.length)
  for(const key of caps) assert.ok(key in en.caps)
  if(sources[n].composer) assert.ok(json('data/evidence.json')[n])
 }
 assert.equal(catalog.videoassets.yes,undefined)
 assert.ok(catalog.aFinaKoFi.no.includes('refunds'))
 assert.ok(catalog.aZoho.early)
})
test('metadata is paginated, excludes prereleases and preserves descriptions',async()=>{
 const entries=Object.fromEntries(Array.from({length:101},(_,i)=>['demo'+i,{}]))
 const data=await collect(entries,async url=>{
  if(url.startsWith('/search')){
   const offset=url.endsWith('=1')?0:100
   return {total_count:101,items:Object.keys(entries).slice(offset,offset+100).map(n=>({full_name:'elcreator/'+n}))}
  }
  return url.includes('/tags')?[{name:'v2'}]:[{tag_name:'beta',prerelease:true},{tag_name:'v1'}]
 })
 assert.deepEqual(data.repos.demo100,{tag:'v2',release:'v1'})
 assert.deepEqual(entries.demo100,{})
})
test('partial, unavailable or changed topic never replaces cache',async()=>{
 mkdirSync('tmp',{recursive:true})
 const file='tmp/test-cache.json'
 writeFileSync(file,'original')
 for(const result of [{incomplete_results:true},{total_count:1,items:[{full_name:'unknown/repo'}]},{total_count:1,items:[{full_name:'elcreator/test'}]}]){
  await assert.rejects(refresh({test:{}},file,async url=>{if(url.includes('tags')) throw Error('network');return result}))
  assert.equal(readFileSync(file,'utf8'),'original')
 }
})
test('build, localized data, SEO and internal targets',()=>{
 execFileSync(process.execPath,['build.js'])
 for(const lang of ['en','uk']){
  if(lang==='uk'&&!existsSync('locales/uk.json')&&process.env.NODE_ENV!=='production') continue
  const data=json('locales/'+lang+'.json')
  assert.deepEqual(shape(data),shape(en))
  const html=readFileSync('dist/'+(lang==='en'?'':'uk/')+'index.html','utf8')
  assert.ok(!html.includes('undefined')&&!html.includes('api.github.com'))
  assert.match(html,/rel="canonical"/)
  assert.ok(html.includes('hreflang="'+lang+'"'))
  const schema=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])
  assert.equal(schema.inLanguage,lang)
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  assert.ok(html.includes('class="back-to-top" href="#top" aria-label="'+data.top+'"'))
  const sections=['audiences','use-cases','architecture','integrations','demos','developers','matrix']
  assert.deepEqual(sections.map(id=>html.indexOf('id="'+id+'"')).slice().sort((a,b)=>a-b),sections.map(id=>html.indexOf('id="'+id+'"')))
  for(const id of ['use','build','extend']) assert.ok(ids.includes(id))
  assert.ok(!html.includes('data-node='))
  for(const path of ['docs/integration/payment-provider.md','docs/integration/accounting-erp.md','docs/integration/document-issuer.md','src/Delivery/EventSubscriberInterface.php','tests/Unit/ProviderSkeletonTest.php','tests/Unit/OrderExportTest.php']) assert.ok(html.includes(path))
  for(const name of names) assert.ok(ids.includes(name))
  for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
   if(url.startsWith('#')) assert.ok(ids.includes(url.slice(1)),url)
   else if(url.startsWith('/')) assert.ok(existsSync('dist'+url+(url.endsWith('/')?'index.html':'')),url)
   else assert.ok(['http:','https:'].includes(new URL(url).protocol))
  }
 }
})
test('production root and project subpath deployment URLs',()=>{
 for(const [base,site] of [['','https://afina.artur.work'],['/afina-site','https://elcreator.github.io']]){
  execFileSync(process.execPath,['build.js'],{env:{...process.env,NODE_ENV:'production',SITE_URL:site,BASE_PATH:base}})
  const root=readFileSync('dist'+base+'/index.html','utf8')
  const uk=readFileSync('dist'+base+'/uk/index.html','utf8')
  const prefix=base
  assert.ok(root.includes(`href="${site}/"`))
  assert.ok(root.includes(`href="${site}${prefix}/uk/"`))
  assert.ok(root.includes(`src="${prefix}/site.js"`))
  assert.ok(root.includes(`content="${site}${prefix}/shop.png"`))
  assert.ok(uk.includes(`href="${prefix}/"`))
  assert.ok(uk.includes(`href="${prefix}/uk/"`))
  assert.ok(readFileSync('dist/sitemap.xml','utf8').includes(`${site}${prefix}/uk/`))
 }
 execFileSync(process.execPath,['build.js'],{env:{...process.env,NODE_ENV:'production',SITE_URL:'https://afina.artur.work',BASE_PATH:''}})
})
