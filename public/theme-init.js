;(function () {
  try {
    var raw = localStorage.getItem('devpocket-preferences')
    var state = raw ? JSON.parse(raw).state : null
    var theme = state && state.theme ? state.theme : 'dark'
    var light =
      theme === 'light' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches)
    document.documentElement.classList.toggle('light', light)
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    document.documentElement.style.colorScheme = light ? 'light' : 'dark'
  } catch {
    document.documentElement.dataset.theme = 'dark'
  }
})()
