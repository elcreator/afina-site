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
const nodes = all('[data-node]')
const notes = all('.notes p')
function selectNode(active) {
  nodes.forEach((node,i)=>{
    node.setAttribute('aria-current',i===active)
    notes[i].hidden = i!==active
  })
}
function selectHashNode() {
  const index = nodes.findIndex(node => node.hash === location.hash)
  if (index >= 0) selectNode(index)
}
selectNode(3)
selectHashNode()
window.addEventListener('hashchange',selectHashNode)
nodes.forEach((node,i)=>node.onclick = event => {
  if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  selectNode(i)
  history.replaceState(null,'',node.hash)
  if (notes[i].getBoundingClientRect().bottom > innerHeight) notes[i].scrollIntoView({block:'nearest'})
})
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
