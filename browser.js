import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined})
const base=process.env.PREVIEW_URL||'http://127.0.0.1:8640'
mkdirSync('tmp',{recursive:true})
try {
 for(const lang of ['en','uk']){
  if(!existsSync('locales/'+lang+'.json'))continue
  const p=await browser.newPage({colorScheme:'light'})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',req=>{
   if(req.failure()?.errorText!=='net::ERR_ABORTED') errors.push(req.url()+' '+req.failure()?.errorText)
  })
  p.on('response',res=>{if(res.status()>=400) errors.push(res.url())})
  p.on('request',req=>{
   if(new URL(req.url()).origin!==new URL(base).origin) errors.push('Unexpected external request '+req.url())
  })
  await p.goto(base+(lang==='en'?'/':'/uk/'))
  await p.setViewportSize({width:1440,height:960})
  const matrixParagraphs=await p.locator('#matrix > .wrap > p').evaluateAll(elements=>elements.map(el=>({
   maxWidth:getComputedStyle(el).maxWidth,
   width:el.getBoundingClientRect().width,
   parentWidth:el.parentElement.getBoundingClientRect().width
  })))
  assert.equal(matrixParagraphs.length,2)
  for(const row of matrixParagraphs) {
   assert.equal(row.maxWidth,'none')
   assert.ok(Math.abs(row.width-row.parentWidth)<1)
  }
  const invalidLinks=await p.locator('a[href]').evaluateAll(anchors=>anchors.filter(a=>{
   const external=a.origin!==location.origin
   return external?(a.target!=='_blank'||!a.relList.contains('noopener')||!a.relList.contains('noreferrer')):a.target==='_blank'
  }).map(a=>a.href))
  assert.deepEqual(invalidLinks,[])
  const stripeDependency=p.locator('[data-dependencies="aFinaStripe"]').first()
  await stripeDependency.hover()
  assert.ok(await p.locator('[data-dependency-target="aFinaStripe"]').evaluate(el=>el.classList.contains('dependency-highlight')))
  await p.mouse.move(0,0)
  assert.equal(await p.locator('.dependency-highlight').count(),0)
  await p.keyboard.press('Tab')
  await stripeDependency.focus()
  assert.ok(await p.locator('[data-dependency-target="aFinaStripe"]').evaluate(el=>el.classList.contains('dependency-highlight')))
  await stripeDependency.blur()
  assert.equal(await p.locator('.dependency-highlight').count(),0)
  await p.evaluate(()=>window.scrollTo(0,0))
  await p.waitForSelector('.back-to-top',{state:'hidden'})
  await p.evaluate(()=>window.scrollTo(0,299))
  await p.waitForFunction(()=>window.scrollY===299)
  assert.ok(await p.locator('.back-to-top').isHidden())
  await p.evaluate(()=>window.scrollTo(0,301))
  await p.waitForSelector('.back-to-top:visible')
  await p.evaluate(()=>window.scrollTo(0,0))
  await p.waitForSelector('.back-to-top',{state:'hidden'})
  for (const width of [1440,1024,768,390,320]){
   await p.setViewportSize({width,height:960})
   await p.evaluate(()=>document.querySelectorAll('.card details,.folds details').forEach(el=>el.open=true))
   await p.screenshot({path:'tmp/'+lang+width+'.png'})
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang+width)
   const overflow=await p.evaluate(()=>[...document.querySelectorAll('*')].filter(el=>{
    const style=getComputedStyle(el)
    return el.getClientRects().length && ['auto','scroll'].includes(style.overflowX) && el.scrollWidth>el.clientWidth+1
   }).map(el=>el.tagName+'.'+el.className))
   assert.deepEqual(overflow,[],lang+' '+width+' horizontal scroll containers')
  }
  await p.click('#menu')
  assert.ok(await p.locator('nav a').first().evaluate(a=>a===document.activeElement))
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#menu').getAttribute('aria-expanded'),'false')
  await p.keyboard.press('Enter')
  await p.click('nav a')
  await p.locator('#matrix a[href="#aDolibarr"]').click()
  await p.waitForSelector('#aDolibarr details[open]')
  await p.click('[data-group="payments"]')
  assert.equal(await p.locator('.card:visible').count(),1)
  await p.fill('#search','noresult!')
  await p.click('#empty button')
  await p.fill('#search','zoho books')
  assert.equal(await p.locator('.card:visible').count(),1)
  await p.click('a.tile[href="#aFinaStripe"]')
  await p.waitForSelector('#aFinaStripe details[open]')
  assert.equal(await p.locator('#architecture .architecture-flow article').count(),6)
  assert.equal(await p.locator('#architecture .workflow li').count(),7)
  await p.click('#theme summary')
  await p.click('[data-theme-choice="dark"]')
  await p.setViewportSize({width:1280,height:940})
  await p.evaluate(()=>window.scrollTo(0,0))
  await p.screenshot({path:'tmp/'+lang+'dark.png'})
  assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'dark')
  await p.click('#theme summary')
  await p.click('[data-theme-choice="system"]')
  for(const colorScheme of ['dark','light']){
   await p.emulateMedia({colorScheme})
   assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),colorScheme)
  }
  await p.locator('#demos').scrollIntoViewIfNeeded()
  await p.waitForSelector('.back-to-top:visible')
  await p.locator('.back-to-top').click()
  await p.waitForFunction(()=>window.scrollY===0)
  await p.waitForSelector('.back-to-top',{state:'hidden'})
  await p.locator('#demos').scrollIntoViewIfNeeded()
  await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
  await p.locator('#demos').screenshot({path:'tmp/'+lang+'demos.png'})
  await p.locator('#architecture').screenshot({path:'tmp/'+lang+'arch.png'})
  await p.setViewportSize({width:320,height:960})
  await p.locator('#matrix').screenshot({path:'tmp/'+lang+'matrix.png'})
  assert.deepEqual(errors,[])
  console.log(lang,'responsive and interaction checks passed')
  await p.close()
  const touch=await browser.newContext({hasTouch:true,viewport:{width:390,height:900}})
  try {
   const mobile=await touch.newPage()
   await mobile.goto(base+(lang==='en'?'/':'/uk/'))
   await mobile.locator('[data-dependencies="aFina aFinaStripe"]').first().tap()
   assert.deepEqual(await mobile.locator('.dependency-highlight').evaluateAll(nodes=>nodes.map(el=>el.dataset.dependencyTarget).sort()),['aFina','aFinaStripe'])
   assert.equal(await mobile.locator('.dependency-tapped').count(),1)
   await mobile.waitForTimeout(1100)
   await mobile.locator('[data-dependencies="aFina sCommerce"]').tap()
   assert.deepEqual(await mobile.locator('.dependency-highlight').evaluateAll(nodes=>nodes.map(el=>el.dataset.dependencyTarget).sort()),['aFina','sCommerce'])
   assert.equal(await mobile.locator('.dependency-tapped').getAttribute('data-dependencies'),'aFina sCommerce')
   await mobile.waitForTimeout(1100)
   assert.deepEqual(await mobile.locator('.dependency-highlight').evaluateAll(nodes=>nodes.map(el=>el.dataset.dependencyTarget).sort()),['aFina','sCommerce'])
   await mobile.waitForFunction(()=>document.querySelectorAll('.dependency-highlight').length===0,null,{timeout:3500})
   assert.equal(await mobile.locator('.dependency-tapped').count(),0)
  } finally {await touch.close()}
 }
} finally {await browser.close()}
