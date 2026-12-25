import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'

const sources=JSON.parse(readFileSync('data/sources.json'))
const dir=mkdtempSync(join(tmpdir(),'afina-audit-'))
console.log(dir)
for(const [name,src] of Object.entries(sources)){
 if(!/^[a-zA-Z0-9-]+$/.test(name)) throw Error('Invalid repository name')
 const repo=join(dir,name)
 const git=(...args)=>execFileSync('git',args,{stdio:'inherit'})
 git('clone','--filter=blob:none','--no-checkout','https://github.com/elcreator/'+name+'.git',repo)
 if(name==='videoassets') git('-C',repo,'checkout',src.sha,'--','README.md','LICENSE')
 else if(src.sha) git('-C',repo,'checkout','--detach',src.sha)
 else git('-C',repo,'ls-tree','HEAD')
}
