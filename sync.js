import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const endpoint='https://api.github.com'
async function github(path){
 const headers={Accept:'application/vnd.github+json','User-Agent':'afina-site-catalog'}
 if(process.env.GITHUB_TOKEN) headers.Authorization='Bearer '+process.env.GITHUB_TOKEN
 const res=await fetch(endpoint+path,{headers,signal:AbortSignal.timeout(15000),redirect:'error'})
 if(!res.ok) throw Error(path+' returned '+res.status)
 return res.json()
}
export async function collect(catalog,get=github){
 const names=new Set()
 let total
 for(let page=1;page<=10;page++){
  const result=await get('/search/repositories?q=topic:evolution-cms-afina+is:public&per_page=100&page='+page)
  if(result.incomplete_results || !result.total_count || result.total_count>1000 || total && total!==result.total_count) throw Error('Incomplete topic search')
  total=result.total_count
  for(const item of result.items) names.add(item.full_name)
  if(names.size===total) break
  if(result.items.length<100) throw Error('Missing repositories')
 }
 const expected=Object.keys(catalog).map(n=>'elcreator/'+n)
 const added=[...names].filter(n=>!expected.includes(n))
 const missing=expected.filter(n=>!names.has(n))
 if(added.length||missing.length||names.size!==total) throw Error(`Manual review required. New: ${added.join(', ')}. Missing: ${missing.join(', ')}`)
 const repos={}
 for(const name of Object.keys(catalog)){
  const path='/repos/elcreator/'+name
  const tags=await get(path+'/tags?per_page=1')
  const releases=await get(path+'/releases?per_page=100')
  if(!Array.isArray(tags)||!Array.isArray(releases)) throw Error('Invalid metadata')
  const release=releases.find(r=>!r.draft&&!r.prerelease)
  const tag=tags[0]?.name
  if(tags.length&&!tag || release&&!release.tag_name || [tag,release?.tag_name].some(v=>v!==undefined && typeof v!=='string')) throw Error('Invalid tag')
  repos[name]={tag:tag??null,release:release?.tag_name??null}
 }
 return {date:new Date().toISOString().slice(0,10),source:'github',repos}
}
export async function refresh(catalog,file,get){
 const data=await collect(catalog,get)
 const temp=file+'.'+process.pid+'.tmp'
 writeFileSync(temp,JSON.stringify(data,null,2)+'\n')
 renameSync(temp,file)
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  await refresh(JSON.parse(readFileSync('data/catalog.json')),'data/metadata.json')
  console.log('Catalog metadata refreshed')
 }catch(error){
  console.error('Snapshot unchanged.',error.message)
  process.exitCode=1
 }
}
