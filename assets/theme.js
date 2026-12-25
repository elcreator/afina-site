try {
  const saved = localStorage.getItem('theme')
  if (['light','dark'].includes(saved)) document.documentElement.dataset.theme = saved
} catch {}
