const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const root = document.documentElement
const choices = all('[data-theme-choice]')
const menus = all('.tools details')
const menu = one('#menu')
const nav = one('#nav')

function closeMenu() {
  menu.setAttribute('aria-expanded','false')
  nav.classList.remove('show')
}
menu.hidden = false
root.classList.add('js')
menu.onclick = () => {
  const open = nav.classList.toggle('show')
  menu.setAttribute('aria-expanded',open)
  if (open) nav.querySelector('a').focus()
}
nav.addEventListener('focusout', event => {
  if (!nav.contains(event.relatedTarget) && event.relatedTarget !== menu) closeMenu()
})
document.addEventListener('click', event => {
  for (const d of menus) if (!d.contains(event.target)) d.open = false
  if (!menu.contains(event.target)) closeMenu()
})
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  for (const d of menus) if (d.open) {
    d.open = false
    d.querySelector('summary').focus()
  }
  if (nav.classList.contains('show')) {
    closeMenu()
    menu.focus()
  }
})
function showTheme() {
  for (const item of choices) item.setAttribute('aria-pressed',item.dataset.themeChoice === (root.dataset.theme || 'system'))
}
one('#theme').hidden = false
showTheme()
for (const item of choices) item.onclick = () => {
  const choice = item.dataset.themeChoice
  if (choice === 'system') delete root.dataset.theme
  else root.dataset.theme = choice
  try { localStorage.setItem('theme',choice) } catch {}
  showTheme()
  one('#theme').open = false
  one('#theme summary').focus()
}

const search = one('#search')
const filters = all('[data-group]')
const cards = all('.card')
const matches = one('#matches')
let category = 'all'
function filter(group) {
  category = group
  const terms = search.value.toLowerCase().trim().split(/\s+/)
  for (const btn of filters) btn.setAttribute('aria-pressed',btn.dataset.group === group)
  let count = 0
  for (const card of cards) {
    card.hidden = (group !== 'all' && group !== card.dataset.category) || !terms.every(term => card.dataset.search.toLowerCase().includes(term))
    if (!card.hidden) count++
  }
  matches.textContent = matches.dataset.label+' '+count
  one('#empty').hidden = count > 0
}
one('.filters').hidden = one('#searchbox').hidden = false
for (const btn of filters) btn.onclick = () => filter(btn.dataset.group)
search.oninput = () => filter(category)
function reset() {
  search.value = ''
  filter('all')
}
one('#empty button').onclick = () => { reset(); search.focus() }
function reveal(hash) {
  const card = cards.find(c => '#'+c.id === hash)
  if (!card) return
  if (card.hidden) reset()
  card.querySelector('details').open = true
  card.scrollIntoView({block:'center'})
  card.querySelector('summary').focus({preventScroll:true})
}
window.addEventListener('hashchange',()=>reveal(location.hash))
for (const a of all('.board a,table a')) a.onclick = () => {
  if (location.hash === a.hash) reveal(a.hash)
}
reveal(location.hash)
const dependencyTriggers = all('.dependency-trigger')
const dependencyTargets = all('[data-dependency-target]')
let dependencyHover = null
let dependencyFocus = null
let dependencyTap = null
let dependencyTimer
let dependencyInput = 'keyboard'
function showDependencies() {
  const active = dependencyTap || dependencyHover || dependencyFocus
  const names = active ? active.dataset.dependencies.split(' ') : []
  for (const target of dependencyTargets) target.classList.toggle('dependency-highlight',names.includes(target.dataset.dependencyTarget))
  for (const trigger of dependencyTriggers) trigger.classList.toggle('dependency-tapped',trigger===dependencyTap)
}
document.addEventListener('pointerdown',event=>{dependencyInput=event.pointerType})
document.addEventListener('keydown',()=>{dependencyInput='keyboard'})
for (const trigger of dependencyTriggers) {
  trigger.addEventListener('pointerenter',event=>{
    if(event.pointerType==='touch') return
    clearTimeout(dependencyTimer)
    dependencyTap=null
    dependencyHover=trigger
    showDependencies()
  })
  trigger.addEventListener('pointerleave',event=>{
    if(event.pointerType==='touch') return
    if(dependencyHover===trigger) dependencyHover=null
    showDependencies()
  })
  trigger.addEventListener('focus',()=>{
    if(dependencyInput==='keyboard') {
      dependencyFocus=trigger
      showDependencies()
    }
  })
  trigger.addEventListener('blur',()=>{
    if(dependencyFocus===trigger) dependencyFocus=null
    showDependencies()
  })
  trigger.addEventListener('click',()=>{
    if(dependencyInput!=='touch') return
    clearTimeout(dependencyTimer)
    dependencyHover=null
    dependencyFocus=null
    dependencyTap=trigger
    showDependencies()
    dependencyTimer=setTimeout(()=>{dependencyTap=null;showDependencies()},2000)
  })
}
const backToTop = one('.back-to-top')
function updateBackToTop() {
  backToTop.hidden = window.scrollY < 300
}
window.addEventListener('scroll',updateBackToTop,{passive:true})
updateBackToTop()
const feedback = one('#feedback')
let timer
for (const button of all('[data-copy]')) {
  button.hidden = false
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(button.previousElementSibling.textContent)
      feedback.textContent = feedback.dataset.ok
    } catch { feedback.textContent = feedback.dataset.error }
    clearTimeout(timer)
    timer = setTimeout(()=>feedback.textContent='',2600)
  }
}
