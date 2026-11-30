import { useEffect } from 'react'

/** One fading ring at the release point of a mouse click or completed tap. */
export function ClickFeedback() {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const ring = document.createElement('span')
    ring.className = 'click-ripple'
    ring.setAttribute('aria-hidden', 'true')

    function clear() { ring.remove() }
    function show(event: MouseEvent) {
      const target = event.target
      if (event.button !== 0 || event.detail === 0 || !(target instanceof Element) ||
          document.hidden || reduced.matches || document.documentElement.dataset.motion === 'reduced' ||
          target.closest('.focus-layout, :disabled, [aria-disabled="true"]')) return

      // A native modal paints above the document. Position its feedback in its own coordinates.
      const dialog = target.closest('dialog[open]')
      let x = event.clientX
      let y = event.clientY
      if (dialog instanceof HTMLDialogElement) {
        const bounds = dialog.getBoundingClientRect()
        if (x < bounds.left || x >= bounds.right || y < bounds.top || y >= bounds.bottom) return
        x = (x - bounds.left) * dialog.offsetWidth / bounds.width - dialog.clientLeft + dialog.scrollLeft
        y = (y - bounds.top) * dialog.offsetHeight / bounds.height - dialog.clientTop + dialog.scrollTop
      }
      ring.style.left = x + 'px'
      ring.style.top = y + 'px'
      const host = dialog ?? document.body
      host.append(ring)
      // Restart immediately on rapid clicks, including two at the same position.
      const animation = ring.getAnimations()[0]
      if (animation) animation.currentTime = 0
    }

    ring.addEventListener('animationend', clear)
    document.addEventListener('click', show, { capture: true, passive: true })
    document.addEventListener('visibilitychange', clear)
    return () => {
      document.removeEventListener('click', show, true)
      document.removeEventListener('visibilitychange', clear)
      clear()
    }
  }, [])
  return null
}
