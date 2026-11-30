// Blocking initialization runs before styles and React to avoid a theme flash.
;(function () {
  var preference = 'system'
  try {
    var saved = localStorage.getItem('knowit-theme')
    if (saved === 'light' || saved === 'dark') preference = saved
    if (localStorage.getItem('knowit-motion') === 'reduced') document.documentElement.dataset.motion = 'reduced'
  } catch { /* Storage may be unavailable; the device preference still works. */ }
  // Device hints are optional. Keep the lightest scenery on constrained devices.
  if (navigator.deviceMemory <= 2 || navigator.connection?.saveData) {
    document.documentElement.dataset.simpleScenery = 'true'
  }
  var dark = preference === 'dark' || (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  var theme = dark ? 'dark' : 'light'
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.themePreference = preference
  document.documentElement.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]').content = dark ? '#171622' : '#f7f6fc'
  function syncVisibility() { document.documentElement.toggleAttribute('data-tab-hidden', document.hidden) }
  document.addEventListener('visibilitychange', syncVisibility)
  syncVisibility()
})()
