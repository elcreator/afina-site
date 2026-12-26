import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

const read = file => JSON.parse(readFileSync(file, 'utf8'))
const catalog = read('data/catalog.json')
const sources = read('data/sources.json')
const evidence = read('data/evidence.json')
const dependencies = read('data/dependencies.json')
const packages = Object.keys(catalog).filter(name => sources[name].composer)
const columns = Object.keys(read('locales/en.json').caps)
const providers = (cap, level = 'yes') => packages.filter(name => catalog[name][level]?.includes(cap)).sort()

test('only published Composer packages have capability rows and evidence', () => {
  assert.deepEqual(Object.keys(evidence).sort(), [...packages].sort())
  for (const [name, row] of Object.entries(catalog)) {
    const flags = ['yes','partial','requires','architecture','no'].flatMap(level => row[level] ?? [])
    assert.equal(new Set(flags).size, flags.length, name)
    assert.ok(flags.every(flag => columns.includes(flag)), name)
    assert.equal(Boolean(flags.length), packages.includes(name), name)
    if (!packages.includes(name)) continue
    assert.deepEqual([...flags].sort(), [...columns].sort(), name + ' must classify every capability')
    assert.match(sources[name].sha, /^[a-f0-9]{40}$/)
    assert.equal(sources[name].license,'GPL-3.0-or-later')
    assert.equal(sources[name].composer, 'elcreator/' + name.toLowerCase())
    assert.equal(evidence[name].length, 2)
    for (const path of evidence[name]) assert.match(path, /^[a-zA-Z0-9/]+$/)
  }
})

test('every dependency marker points to reviewed examples', () => {
  for (const name of packages) {
    const declared = catalog[name].requires || []
    assert.deepEqual(Object.keys(dependencies[name] || {}).sort(), [...declared].sort())
    for (const targets of Object.values(dependencies[name] || {})) {
      assert.ok(targets.length)
      assert.equal(new Set(targets).size, targets.length)
      for (const target of targets) assert.ok(packages.includes(target) || target === 'sCommerce')
    }
  }
  assert.deepEqual(dependencies.aFinaSubscriptions.checkout,['aFina','aFinaStripe'])
  assert.deepEqual(dependencies.aFinaSubscriptions.access,['aPaywall'])
  assert.deepEqual(dependencies.aVoucher.checkout,['aFina','sCommerce'])
})

test('checkout and provider refunds stay separate from reactions to payments', () => {
  for (const column of ['checkout','recurring','refunds']) assert.deepEqual(providers(column), ['aFinaStripe'])
  assert.deepEqual(providers('refunds','requires'), ['aFina','aFinaSubscriptions'])
  assert.ok(catalog.aFinaSubscriptions.requires.includes('checkout'))
  assert.ok(catalog.aFinaBuymeacoffee.partial.includes('refundEvents'))
  assert.ok(catalog.aFinaKoFi.no.includes('refundEvents'))
  assert.deepEqual(providers('settlement'), [])
  assert.deepEqual(providers('settlement','partial'), ['aFinaStripe'])
  assert.ok(catalog.aFina.requires.includes('settlement'))
  assert.ok(catalog.aVoucher.requires.includes('checkout'))
})

test('issuer, read-back and opt-in workflows have distinct boundaries', () => {
  const issuers = ['aFinaEfaktura','aFinaFakturoid','aZoho']
  assert.deepEqual(providers('invoices'), issuers)
  for (const name of issuers) assert.equal(catalog[name].early, true)
  for (const name of ['aDolibarr','aFina']) {
    for (const cap of ['invoices','credit']) assert.ok(catalog[name].architecture.includes(cap))
  }
  assert.deepEqual(providers('peppol'), ['aFinaEfaktura'])
  assert.ok(catalog.aZoho.partial.includes('credit'))
  assert.ok(catalog.aPaywall.partial.includes('mcp'))
  assert.ok(catalog.aFinaEfaktura.partial.includes('reconcile'))
  assert.ok(catalog.aZoho.no.includes('webhooks'))
  assert.ok(catalog.aZoho.no.includes('mcp'))
  assert.ok(catalog.aDolibarr.architecture.includes('documents'))
})

test('each locale renders the same ordered capabilities and source links', () => {
  for (const lang of ['en','uk']) {
    if (!existsSync('locales/'+lang+'.json')) continue
    const t = read('locales/'+lang+'.json')
    assert.deepEqual(Object.keys(t.caps), columns)
    const page = readFileSync('dist/'+(lang==='en'?'':'uk/')+'index.html','utf8')
    const legend = page.match(/<div class="legend">([\s\S]*?)<\/div>/)?.[1]
    assert.ok(legend)
    assert.ok(!legend.includes(t.states[5]))
    for (const label of t.states.slice(0,5)) assert.ok(legend.includes(label))
    assert.ok(page.includes(t.privacy))
    for (const name of packages) {
      const {sha,composer} = sources[name]
      const base = 'https://github.com/elcreator/'+name+'/blob/main'
      assert.ok(page.includes(base+'/README.md'))
      assert.ok(page.includes('cd core\ncomposer require '+composer+'\nphp artisan migrate'))
      const card = page.match(new RegExp('<article class="card" id="'+name+'"[\\s\\S]*?</article>'))?.[0]
      assert.ok(card)
      assert.ok(!card.includes('<dt>'+t.license+'</dt>'))
      assert.ok(!card.includes('<code>'+sha.slice(0,8)+'</code>'))
      assert.ok(!card.includes('>'+t.implementation+' '))
      assert.ok(!card.includes('>'+t.tests+' '))
    }
    assert.match(page,/name="referrer" content="no-referrer"/)
    assert.doesNotMatch(page,/https:\/\/github\.com\/[^"\s]+\/(?:blob|tree|commit)\/[a-f0-9]{7,40}(?:[\/#"\s]|$)/i)
    assert.ok(t.reviewText.includes('1C/BAS'))
    assert.ok(page.includes('Content-Security-Policy'))
    assert.ok(page.includes("connect-src 'none'"))
    assert.ok(!page.includes('&amp;amp;'))
    const schema = JSON.parse(page.match(/application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(schema.description,t.intro)
    assert.deepEqual(schema.mainEntity.itemListElement.map(row=>row.item.description),packages.map(n=>t.packages[n][0]))
    assert.ok(page.includes('/docs/development.md'))
    for (const token of ['^3.5.9','^8.3','^1.4.2','^8.4','mcp:write','mcp:destructive','afina_refund','afina_capture','afina:deliver','schedule:run']) {
      assert.ok(JSON.stringify(t.developer).includes(token), lang+' '+token)
    }
    assert.doesNotMatch(page,/<(?:script|img|iframe)\b[^>]*\bsrc="(?:https?:)?\/\//i)
    assert.equal(page.match(/<td /g)?.length, packages.length * columns.length)
    for (const caps of Object.values(dependencies)) {
      for (const targets of Object.values(caps)) {
        assert.ok(page.includes('data-dependencies="'+targets.join(' ')+'"'))
        for (const target of targets) assert.ok(page.includes('data-dependency-target="'+target+'"'))
      }
    }
    for (const label of Object.values(t.caps)) {
      const escaped = label.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
      assert.equal(page.split('data-label="'+escaped+'"').length - 1, packages.length)
    }
  }
})

test('invalid deployment origins cannot produce misleading canonical URLs', () => {
  for (const url of ['https://user@example.com','https://example.com/nested','data:,page']) {
    const result = spawnSync(process.execPath,['build.js'],{env:{...process.env,SITE_URL:url},encoding:'utf8'})
    assert.match(result.stderr,/SITE_URL must be a site origin/)
  }
})
