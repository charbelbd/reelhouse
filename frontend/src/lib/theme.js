export function applyTheme() {
  document.documentElement.setAttribute('data-theme', 'dark')
  try { localStorage.removeItem('reelhouse_theme') } catch {  }
}
