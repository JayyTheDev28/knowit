import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

export function RouteEffects() {
  const { pathname, hash } = useLocation()
  const previous = useRef(pathname)
  useEffect(() => {
    const heading = document.querySelector('h1')
    document.title = heading ? `${heading.textContent} | Knowit` : 'Knowit'
    if (hash) {
      let anchor = hash.slice(1)
      try { anchor = decodeURIComponent(anchor) } catch { /* Ignore malformed URL encoding. */ }
      const target = document.getElementById(anchor)
      target?.scrollIntoView()
      if (target?.hasAttribute('tabindex')) target.focus({ preventScroll: true })
    } else if (previous.current !== pathname) {
      window.scrollTo(0, 0)
      const main = document.getElementById('main-content')
      main?.focus({ preventScroll: true })
    }
    previous.current = pathname
  }, [pathname, hash])
  return null
}
