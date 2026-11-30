import { useEffect, useRef } from 'react'

/** Track a local surface without re-rendering its children or polling while idle. */
export function usePointerDepth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const surface = ref.current
    if (!surface || document.documentElement.dataset.simpleScenery) return
    const media = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 48rem) and (prefers-reduced-motion: no-preference)')
    let frame = 0
    let x = 0
    let y = 0

    function reset() {
      cancelAnimationFrame(frame)
      frame = 0
      surface?.style.removeProperty('--pointer-x')
      surface?.style.removeProperty('--pointer-y')
      surface?.removeAttribute('data-tracking')
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') { reset(); return }
      x = event.clientX
      y = event.clientY
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        if (!surface) return
        const rect = surface.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        const unit = (value: number) => Math.max(-1, Math.min(1, 2 * value - 1)).toFixed(3)
        surface.style.setProperty('--pointer-x', unit((x - rect.left) / rect.width))
        surface.style.setProperty('--pointer-y', unit((y - rect.top) / rect.height))
        surface.setAttribute('data-tracking', '')
      })
    }
    function sync() {
      if (media.matches && !document.hidden && document.documentElement.dataset.motion !== 'reduced') {
        surface?.addEventListener('pointermove', move, { passive: true })
      } else {
        surface?.removeEventListener('pointermove', move)
        reset()
      }
    }
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
    media.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    surface.addEventListener('pointerleave', reset)
    surface.addEventListener('pointercancel', reset)
    sync()
    return () => {
      observer.disconnect()
      media.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      surface.removeEventListener('pointermove', move)
      surface.removeEventListener('pointerleave', reset)
      surface.removeEventListener('pointercancel', reset)
      reset()
    }
  }, [])
  return ref
}
