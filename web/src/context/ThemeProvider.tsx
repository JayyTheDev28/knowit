import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext, type ThemePreference } from './theme-context'

function readPreference(value: string | null | undefined): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system'
}

function applyTheme(preference: ThemePreference) {
  const dark = preference === 'dark' || (preference === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  const theme = dark ? 'dark' : 'light'
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.themePreference = preference
  document.documentElement.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#171622' : '#f7f6fc')
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setState] = useState(() => readPreference(document.documentElement.dataset.themePreference))
  const setPreference = useCallback((value: ThemePreference) => {
    try { localStorage.setItem('knowit-theme', value) } catch { /* Keep the choice for this session. */ }
    applyTheme(value)
    setState(value)
  }, [])
  useEffect(() => {
    applyTheme(preference)
    const media = matchMedia('(prefers-color-scheme: dark)')
    const onSystemChange = () => { if (preference === 'system') applyTheme('system') }
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'knowit-theme' || event.key === null) {
        const next = readPreference(event.newValue)
        applyTheme(next)
        setState(next)
      }
    }
    media.addEventListener('change', onSystemChange)
    window.addEventListener('storage', onStorage)
    return () => {
      media.removeEventListener('change', onSystemChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [preference])
  const value = useMemo(() => ({ preference, setPreference }), [preference, setPreference])
  return <ThemeContext value={value}>{children}</ThemeContext>
}
