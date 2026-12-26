import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,mkdirSync,writeFileSync,mkdtempSync,cpSync,appendFileSync,rmSync} from 'node:fs'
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
  const caps=[...c.yes||[],...c.partial||[],...c.requires||[],...c.architecture||[],...c.no||[]]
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
 const evoLogo=readFileSync('assets/evo.svg','utf8')
 assert.match(evoLogo,/<path fill="#000000"/)
 for(const lang of ['en','uk']){
  if(lang==='uk'&&!existsSync('locales/uk.json')&&process.env.NODE_ENV!=='production') continue
  const data=json('locales/'+lang+'.json')
  assert.deepEqual(shape(data),shape(en))
  const html=readFileSync('dist/'+(lang==='en'?'':'uk/')+'index.html','utf8')
  assert.ok(!html.includes('undefined')&&!html.includes('api.github.com'))
  assert.equal((html.match(/fill="var\(--logo-fg\)"/g)||[]).length,6)
  assert.equal((html.match(/fill="var\(--logo-bg\)"/g)||[]).length,2)
  assert.equal((html.match(/fill="#ffd040"/g)||[]).length,2)
  assert.match(html,/rel="canonical"/)
  assert.ok(html.includes('hreflang="'+lang+'"'))
  const schema=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])
  assert.equal(schema.inLanguage,lang)
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  assert.ok(html.includes('class="back-to-top" href="#top" aria-label="'+data.top+'"'))
  const sections=['evolution','audiences','use-cases','architecture','integrations','demos','developers','matrix']
  assert.deepEqual(sections.map(id=>html.indexOf('id="'+id+'"')).slice().sort((a,b)=>a-b),sections.map(id=>html.indexOf('id="'+id+'"')))
  for(const id of ['use','build','extend']) assert.ok(ids.includes(id))
  assert.ok(!html.includes('data-node='))
  for(const path of ['docs/integration/payment-provider.md','docs/integration/accounting-erp.md','docs/integration/document-issuer.md','src/Delivery/EventSubscriberInterface.php','tests/Unit/ProviderSkeletonTest.php','tests/Unit/OrderExportTest.php']) assert.ok(html.includes(path))
  for(const name of names) assert.ok(ids.includes(name))
  for(const href of ['https://evo.im/','https://github.com/evolution-cms/evolution','https://evo.im/team.html']) assert.ok(html.includes('href="'+href+'"'))
  for(const [tag] of html.matchAll(/<a\b[^>]*>/g)){
   const href=tag.match(/\bhref="([^"]+)"/)?.[1]
   assert.ok(href,tag)
   if(/^https?:\/\//.test(href)){
    assert.match(tag,/\btarget="_blank"/)
    assert.match(tag,/\brel="noopener noreferrer"/)
   }else assert.doesNotMatch(tag,/\btarget="_blank"/)
  }
  for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
   if(url.startsWith('#')) assert.ok(ids.includes(url.slice(1)),url)
   else if(url.startsWith('/')) {
    const path=new URL(url,'https://example.test').pathname
    assert.ok(existsSync('dist'+path+(path.endsWith('/')?'index.html':'')),url)
   }
   else {
    const target=new URL(url)
    assert.ok(['http:','https:'].includes(target.protocol))
    if(target.hostname==='github.com'){
     const parts=target.pathname.split('/')
     const index=parts.findIndex(part=>['blob','tree','commit'].includes(part))
     if(index>=0) assert.equal(parts[index+1],'main',url)
    }
   }
  }
 }
})
test('changed assets receive new URLs and unchanged assets keep theirs',()=>{
 mkdirSync('tmp',{recursive:true})
 const dir=mkdtempSync('tmp/cache-test-')
 try {
  for(const name of ['build.js','art.js','package.json','assets','data','locales']) cpSync(name,dir+'/'+name,{recursive:true})
  const build=()=>execFileSync(process.execPath,['build.js'],{cwd:dir,env:{...process.env,NODE_ENV:'production',SITE_URL:'https://afina.artur.work',BASE_PATH:''}})
  const url=(html,file)=>html.match(new RegExp('/'+file.replace('.','\\.')+'\\?v=[0-9a-f]{16}'))?.[0]
  build()
  const before=readFileSync(dir+'/dist/index.html','utf8')
  appendFileSync(dir+'/assets/style.css','\nbody{letter-spacing:0.01px}\n')
  build()
  const after=readFileSync(dir+'/dist/index.html','utf8')
  assert.ok(url(before,'style.css'))
  assert.notEqual(url(before,'style.css'),url(after,'style.css'))
  assert.equal(url(before,'site.js'),url(after,'site.js'))
  assert.ok(existsSync(dir+'/dist/style.css'))
 } finally { rmSync(dir,{recursive:true,force:true}) }
})
test('production root and project subpath deployment URLs',()=>{
 for(const [base,site] of [['','https://afina.artur.work'],['/afina-site','https://elcreator.github.io']]){
  execFileSync(process.execPath,['build.js'],{env:{...process.env,NODE_ENV:'production',SITE_URL:site,BASE_PATH:base}})
  const root=readFileSync('dist'+base+'/index.html','utf8')
  const uk=readFileSync('dist'+base+'/uk/index.html','utf8')
  const prefix=base
  assert.ok(root.includes(`href="${site}/"`))
  assert.ok(root.includes(`href="${site}${prefix}/uk/"`))
  assert.match(root,new RegExp(`src="${prefix}/site\\.js\\?v=[0-9a-f]{16}"`))
  assert.match(root,new RegExp(`content="${site}${prefix}/shop\\.png\\?v=[0-9a-f]{16}"`))
  assert.ok(uk.includes(`href="${prefix}/"`))
  assert.ok(uk.includes(`href="${prefix}/uk/"`))
  assert.ok(readFileSync('dist/sitemap.xml','utf8').includes(`${site}${prefix}/uk/`))
 }
 execFileSync(process.execPath,['build.js'],{env:{...process.env,NODE_ENV:'production',SITE_URL:'https://afina.artur.work',BASE_PATH:''}})
})
