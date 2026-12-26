import {readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {icon,board,badge} from './art.js'

const json=(file,reviver)=>JSON.parse(readFileSync(file,'utf8'),reviver)
const catalog=json('data/catalog.json')
const dependencies=json('data/dependencies.json')
const sources=json('data/sources.json')
const meta=json('data/metadata.json')
const site=new URL(process.env.SITE_URL || 'http://localhost:8640')
if(!['http:','https:'].includes(site.protocol)||site.username||site.password||site.pathname!=='/'||site.search||site.hash) throw Error('SITE_URL must be a site origin')
const origin=site.origin
const basePath=process.env.BASE_PATH||''
if(basePath && (!/^\/[A-Za-z0-9._~-]+(?:\/[A-Za-z0-9._~-]+)*$/.test(basePath)||basePath==='/'||basePath.endsWith('/'))) throw Error('BASE_PATH must be an absolute path without a trailing slash')
const asset=path=>{
 const name=path.replace(/^\//,'')
 const file='assets/'+name
 const version=existsSync(file)?'?v='+createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,16):''
 return basePath+'/'+name+version
}
const evoLogo=size=>readFileSync('assets/evo.svg','utf8').replace(/^<\?xml[^>]+>\s*/,'').replace('width="512" height="512"','width="'+size+'" height="'+size+'"').replace('<path fill="#000000"','<circle cx="45.1" cy="42.5" r="31.5" fill="var(--logo-bg)"/><path fill="var(--logo-fg)"').replaceAll('fill="#000000"','fill="var(--logo-fg)"')
if(process.env.NODE_ENV==='production' && !origin.startsWith('https://')) throw Error('Provide an HTTPS SITE_URL')
const languages={en:['English','en_US'],uk:['Українська','uk_UA'],cs:['Čeština','cs_CZ'],sk:['Slovenčina','sk_SK'],pl:['Polski','pl_PL']}
const langs=Object.fromEntries(Object.entries(languages).filter(([k])=>['en','uk'].includes(k)||existsSync('locales/'+k+'.json')).map(([k,[name]])=>[k,name]))
const locales=Object.keys(langs).filter(k=>existsSync('locales/'+k+'.json'))
if(process.env.NODE_ENV==='production' && locales.length!==Object.keys(langs).length) throw Error('Missing translation')
const route=k=>basePath+(k==='en'?'/':'/'+k+'/')
const gh=n=>'https://github.com/elcreator/'+n
const topic='https://github.com/topics/evolution-cms-afina'
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ${icon('out',15)}</a>`
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const list=(obj,fn)=>Object.entries(obj).map(([k,v])=>fn(k,v)).join('')
const launch=n=>`git clone ${gh(n)}.git\ncd ${n}\nbin/demo.sh up`
const symbols=['✓','◐','↗','−','×','?']
const doc=(name,path)=>gh(name)+'/blob/main/'+path
const packages=Object.keys(catalog).filter(n=>sources[n].composer)
const state=(p,k)=>p.yes?.includes(k)?0:p.partial?.includes(k)?1:p.requires?.includes(k)?2:p.architecture?.includes(k)?3:p.no?.includes(k)?4:5
const wordmark=`<a class="brand" href="#top"><img width="34" height="34" alt="" src="${asset('mark.svg')}">aFina</a>`

function page(lang){
 const file='locales/'+lang+'.json'
 const raw=json(file)
 const t=json(file,(_,value)=>typeof value==='string'?esc(value):value)
 const code=s=>`<div class="code"><pre tabindex="0"><code>${esc(s)}</code></pre><button aria-label="${t.copy}" title="${t.copy}" data-copy hidden>${icon('copy',17)}</button></div>`
 const video=p=>link('https://raw.githubusercontent.com/elcreator/videoassets/main/evo-shop-demo/'+p.video+'.mp4',t.clip)
 const button=(id,label,active)=>`<button type="button" data-group="${id}" aria-pressed="${active}">${label}</button>`
 function card(n,p){
  const [summary,more]=t.packages[n],src=sources[n],m=meta.repos[n]
  const status=p.early?t.early:p.demo?t.demo:src.composer?t.series:t.media
  const caps=Object.keys(raw.caps).filter(k=>state(p,k)<2).map(k=>raw.caps[k]).join(' · ')
  const install=src.composer?'cd core\ncomposer require '+src.composer+'\nphp artisan migrate':p.demo?launch(n):''
  return `<article class="card" id="${n}" data-category="${p.group}" data-search="${esc([n,p.service,p.country,raw.groups[p.group],...raw.packages[n],caps,src.composer].join(' '))}">
   <div class="cardtop">${badge(p.icon,asset)}<div><h3>${n}</h3><span>${p.service||t.groups[p.group]}${p.country?' · '+p.country:''}</span></div>
   <a class="repo" href="${gh(n)}" target="_blank" rel="noopener noreferrer" aria-label="${n} · GitHub">${icon('out')}</a></div>
   <p>${summary}</p>
   ${p.early?`<small class="warn">${status}</small>`:''}
   <details><summary>${t.details}<span class="sr"> · ${n}</span> ${icon('plus',17)}</summary>
    <p>${more}</p>
    <dl>${!p.early?`<dt>${t.review}</dt><dd>${status}</dd>`:''}
    ${m.release?`<dt>${t.release}</dt><dd>${esc(m.release)}</dd>`:''}
    ${m.tag && m.tag!==m.release?`<dt>${t.tag}</dt><dd>${esc(m.tag)}</dd>`:''}
    </dl>
    ${install?`<strong>${t.install}</strong>${code(install)}`:''}
    <div class="links">${link(gh(n),'GitHub')}${src.sha?link(doc(n,'README.md'),t.docs):''}${link(gh(n)+'/issues',t.issues)}
    ${src.composer?link('https://packagist.org/packages/'+src.composer,'Packagist'):''}
    ${p.video?video(p):''}${p.demo?`<a href="#${p.demo}">${t.demo}</a>`:''}</div>
   </details>
  </article>`
 }
 const folds=(rows,group)=>rows.map(([h,p],i)=>`<details name="${group}" ${i?'':'open'}><summary>${h}${icon('plus')}</summary><p>${p}</p></details>`).join('')
 function showcase(id){
  const n='evo-'+id+'-demo',[title,desc,req]=t[id]
  return `<article id="${id}"><figure><img loading="lazy" src="${asset(id+'.png')}" width="1180" height="580" alt="${title}"><figcaption>${t.preview}</figcaption></figure>
  <h3>${title}</h3><p>${desc}</p><strong>${req}</strong>${code(launch(n))}
  <div class="links">${link(gh(n),n)}${id==='shop'?link(doc(n,'docs/videos.md'),t.videos)+video(catalog[n]):''}</div></article>`
 }
 const here=origin+route(lang)
 const schema={'@context':'https://schema.org','@type':'WebPage',name:raw.title,url:here,inLanguage:lang,description:raw.intro,
 mainEntity:{'@type':'ItemList',itemListElement:packages.map((n,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'SoftwareSourceCode',name:n,codeRepository:gh(n),programmingLanguage:'PHP',description:raw.packages[n][0],license:doc(n,'LICENSE')}}))}}
 return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'; connect-src 'none'; style-src 'self' 'unsafe-inline'">
<title>${t.title}</title><meta name="description" content="${t.intro}">
<link rel="canonical" href="${here}">
${locales.map(k=>`<link rel="alternate" hreflang="${k}" href="${origin+route(k)}">`).join('')}
<link rel="alternate" hreflang="x-default" href="${origin}/">
<meta property="og:type" content="website"><meta property="og:site_name" content="aFina">
<meta property="og:title" content="${t.title}"><meta property="og:description" content="${t.intro}">
<meta property="og:url" content="${here}"><meta property="og:image" content="${origin+asset('shop.png')}"><meta property="og:image:alt" content="${t.shop[0]} · ${t.preview}">
<meta property="og:locale" content="${languages[lang][1]}">
<link rel="icon" href="${asset('mark.svg')}"><script src="${asset('theme.js')}"></script><link rel="stylesheet" href="${asset('style.css')}"><script defer src="${asset('site.js')}"></script>
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
</head><body id="top">
<a class="skip" href="#main">${t.skip}</a>
<header><div class="wrap bar">${wordmark}
<nav id="nav">${['workflows','architecture','integrations','demos','developers'].map(id=>`<a href="#${id==='workflows'?'use-cases':id}">${t.nav[id]}</a>`).join('')}</nav>
<div class="tools">
<details><summary aria-label="${t.language} · ${lang.toUpperCase()}">${icon('globe',17)}${lang.toUpperCase()}${icon('down',14)}</summary><div class="popup">
${locales.map(k=>`<a lang="${k}" hreflang="${k}" href="${route(k)}" ${k===lang?'aria-current="page"':''}>${langs[k]}</a>`).join('')}</div></details>
<details hidden id="theme"><summary aria-label="${t.theme}">${icon('light')}${icon('dark')}</summary>
<div class="popup">${['system','light','dark'].map((k,i)=>`<button data-theme-choice="${k}">${icon(k,17)} ${t.themes[i]}</button>`).join('')}</div></details>
<a class="git" href="${gh('aFina')}" target="_blank" rel="noopener noreferrer" aria-label="${t.github}">${icon('github',19)}<span>GitHub</span>${icon('out',15)}</a>
<button id="menu" hidden aria-controls="nav" aria-expanded="false" aria-label="${t.menu}">${icon('menu',24)}</button>
</div></div></header>
<main id="main">
<div class="hero"><div class="wrap split">
<div class="lead"><div class="eyebrow">${evoLogo(24)}${t.eyebrow}</div>
<h1>${t.headline} <em>${t.accent}</em></h1><p>${t.intro}</p>
<div class="actions"><a class="btn primary" href="#integrations">${t.explore} ${icon('arrow')}</a><a class="btn" href="#demos">${icon('play',18)}${t.try}</a></div></div>
${board(t)}</div></div>
<section id="evolution"><div class="wrap evolution-intro">
${evoLogo(72)}
<div><h2>${t.evolution.title}</h2><p>${t.evolution.description}</p>
<div class="links">${link('https://evo.im/',t.evolution.website)}${link('https://github.com/evolution-cms/evolution',t.evolution.source)}${link('https://evo.im/team.html',t.evolution.team)}</div></div>
</div></section>
<section id="audiences" class="tone"><div class="wrap">
<div class="section-intro"><h2>${t.architectureContent.audienceTitle}</h2><p>${t.architectureContent.audienceIntro}</p></div>
<div class="audience-grid">${t.architectureContent.audiences.map(([title,role,body,first,second],i)=>`<article id="${['use','build','extend'][i]}"><p class="role">${role}</p><h3>${title}</h3><p>${body}</p><div class="links"><a href="#${['integrations','use-cases','developers'][i]}">${first} ${icon('arrow',17)}</a>${link([doc('aFina','README.md'),doc('aFina','docs/integration/scommerce-shop.md'),doc('aFina','docs/integration/payment-provider.md')][i],second)}</div></article>`).join('')}</div>
</div></section>
<section id="use-cases"><div class="wrap"><h2>${t.architectureContent.useCasesTitle}</h2><div class="use-grid">${t.architectureContent.useCases.map(([title,body,label],i)=>`<article><h3>${title}</h3><p>${body}</p>${i===2?link(doc('aFina','docs/integration/scommerce-shop.md'),label):`<a href="#${['shop','saas'][i]}">${label} ${icon('arrow',17)}</a>`}</article>`).join('')}</div></div></section>
<section id="architecture" class="tone"><div class="wrap">
<div class="section-intro"><h2>${t.architectureContent.title}</h2><p>${t.architectureContent.intro}</p></div>
<div class="architecture-flow">${t.architectureContent.layers.map(([title,body],i)=>`<article class="architecture-layer layer-${i}"><span class="layer-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><div><h3>${title}</h3><p>${body}</p></div></article>`).join('')}</div>
<div class="relations"><h3>${t.architectureContent.linksTitle}</h3><dl>${t.architectureContent.relations.map(([title,body])=>`<div><dt>${title}</dt><dd>${body}</dd></div>`).join('')}</dl></div>
<div class="workflow"><h3>${t.architectureContent.workflowTitle}</h3><p>${t.architectureContent.workflowIntro}</p><ol>${t.architectureContent.workflow.map(([number,title,body])=>`<li><span class="workflow-number" aria-hidden="true">${number}</span><div><h4>${title}</h4><p>${body}</p></div></li>`).join('')}</ol>${link(doc('evo-shop-demo','docs/scenarios/01-card-payment-to-dolibarr.md'),t.architectureContent.workflowLink)}</div>
</div></section>
<section id="integrations" class="tone"><div class="wrap">
<div class="heading"><h2>${t.catalog}</h2><label hidden id="searchbox">${icon('search')}<input type="search" aria-label="${t.search}" placeholder="${t.search}" id="search"></label></div>
<div class="filters" hidden>${button('all',t.all,true)}${list(t.groups,(k,s)=>button(k,s,false))}</div>
<div role="status" class="sr" data-label="${t.matching}" id="matches"></div>
<div class="grid">${list(catalog,card)}</div>
<div id="empty" hidden><p>${t.empty}</p><button class="btn">${t.reset}</button></div>
<div class="after"><p>${t.reviewText}</p><a href="#matrix">${t.compare} ${icon('arrow',17)}</a></div></div></section>
<section class="tone"><div class="wrap"><h2>${t.reliable}</h2>
<ol>${t.steps.slice(1).map(([h,p])=>`<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>
<div class="columns"><div>${code('bin/demo.sh dolibarr-stop\nbin/demo.sh order --items HOME-CANDLE:1,HOME-CUSHION:1\nbin/demo.sh dolibarr-start')}${link(doc('evo-shop-demo','docs/scenarios/03-dolibarr-unreachable.md'),t.scenario)}</div>
<div class="folds">${folds(t.mechanics,'reliability')}<p class="audit">${t.auditTrail}</p></div></div></div></section>
<section id="demos" class="tone"><div class="wrap"><h2>${t.demoTitle}</h2><p>${t.demoIntro}</p><div class="pair">${showcase('shop')}${showcase('saas')}</div></div></section>
<section class="tone" id="developers"><div class="wrap">
<div class="section-intro"><h2>${t.architectureContent.devTitle}</h2><p>${t.architectureContent.devIntro}</p></div>
<div class="dev-grid">${t.architectureContent.devGroups.map(([title,body,...labels],i)=>{
 const paths=[
  [['aFina','README.md'],['aFina','docs/connections.md']],
  [['aFina','docs/integration/scommerce-shop.md'],['aFina','docs/integration/subscriptions-saas.md'],['aFina','src/Delivery/EventSubscriberInterface.php'],['aFina','tests/Unit/SubscriptionRegistryTest.php']],
  [['aFina','docs/integration/payment-provider.md'],['aFina','docs/integration/accounting-erp.md'],['aFina','docs/integration/document-issuer.md'],['aFinaStripe','src/StripeProvider.php'],['aFinaStripe','tests/Unit/ProviderSkeletonTest.php'],['aDolibarr','src/Orders/OrderExporter.php'],['aDolibarr','tests/Unit/OrderExportTest.php']]
 ]
 return `<article><h3>${title}</h3><p>${body}</p><div class="dev-links">${labels.map((label,j)=>link(doc(...paths[i][j]),label)).join('')}</div></article>`
}).join('')}</div><div class="links">${link(doc('aFina','docs/development.md'),t.guides[3])}${link(doc('aFina','docs/mcp.md'),t.guides[4])}</div></div></section>
<section id="matrix"><div class="wrap"><h2>${t.matrix}</h2><p>${t.matrixHint}</p>
<div class="legend">${symbols.slice(0,5).map((s,i)=>`<span><b class="s${i}">${s}</b> ${t.states[i]}</span>`).join('')}</div>
<div class="scroll"><table aria-label="${t.matrix}"><thead><tr><th scope="col">${t.package}</th>${Object.values(t.caps).map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
<tbody>${packages.map(n=>`<tr><th scope="row"><a data-dependency-target="${n}" href="#${n}">${n}</a>${n==='aVoucher'?`<span class="external-dependency">${t.dependencyExternal} <a data-dependency-target="sCommerce" href="https://github.com/Seiger/sCommerce" target="_blank" rel="noopener noreferrer">sCommerce</a></span>`:''}</th>${Object.keys(t.caps).map(k=>{
 const i=state(catalog[n],k)
 const names=dependencies[n]?.[k]
 const label=names?`${t.caps[k]} · ${t.states[i]} · ${t.dependencyExamples}: ${names.join(', ')}`:''
 return `<td class="s${i}" title="${names?label:t.states[i]}" data-label="${t.caps[k]}">${names?`<button class="dependency-trigger" data-dependencies="${names.join(' ')}" data-examples="${t.dependencyExamples}: ${names.join(', ')}" aria-label="${label}">${symbols[i]}</button>`:`<span aria-hidden="true">${symbols[i]}</span><span class="sr">${t.states[i]}</span>`}</td>`
}).join('')}</tr>`).join('')}</tbody></table></div><p>${t.matrixNote}</p></div></section>
<section><div class="wrap pair"><div><h2>${t.partners}</h2><p>${t.partnerCopy}</p>${link(topic,t.repositories)}</div>
<div><h2>${t.contribute}</h2><p>${t.contributeCopy}</p><p>${t.security}</p><div class="links">${link(doc('aFina','CONTRIBUTING.md'),t.guide)}${link(doc('aFina','SECURITY.md'),t.policy)}${link(gh('aFina')+'/issues',t.issues)}</div></div></div></section>
</main><footer><div class="wrap bar">${wordmark}<a href="#top">${t.top}</a>${link(topic,t.github)}</div><p class="wrap">${t.privacy}</p></footer>
<a class="back-to-top" href="#top" aria-label="${t.top}" title="${t.top}">${icon('arrow',20)}</a>
<div role="status" id="feedback" data-ok="${t.copied}" data-error="${t.failure}"></div></body></html>`
}
rmSync('dist',{recursive:true,force:true})
mkdirSync('dist',{recursive:true})
cpSync('assets','dist',{recursive:true})
for(const lang of locales){
 mkdirSync('dist'+route(lang),{recursive:true})
 writeFileSync('dist'+route(lang)+'index.html',page(lang))
}
writeFileSync('dist/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${origin+asset('sitemap.xml')}\n`)
writeFileSync('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locales.map(k=>`<url><loc>${origin+route(k)}</loc></url>`).join('')}</urlset>`)
