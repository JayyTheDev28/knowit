import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement } from 'react'

/** The child must be a focusable element; essential help belongs in visible text. */
export function Tooltip({ content, children }: { content: string; children: ReactElement<{ 'aria-describedby'?: string }> }) {
  const id = useId()
  const anchor = useRef<HTMLSpanElement>(null)
  const bubble = useRef<HTMLSpanElement>(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const visible = (hovered || focused) && !dismissed
  useLayoutEffect(() => {
    if (!visible) return
    const position = () => {
      if (!anchor.current || !bubble.current) return
      const parent = anchor.current.getBoundingClientRect()
      const bounds = bubble.current.getBoundingClientRect()
      const left = Math.max(12, Math.min(parent.left + (parent.width - bounds.width) / 2, innerWidth - bounds.width - 12))
      bubble.current.style.left = `${left - parent.left}px`
      bubble.current.style.transform = 'none'
      bubble.current.dataset.side = parent.top < bounds.height + 12 ? 'bottom' : 'top'
    }
    position()
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => { window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true) }
  }, [visible])
  useEffect(() => {
    if (!visible) return
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setDismissed(true) }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [visible])
  return <span ref={anchor} className="relative inline-flex" onMouseEnter={() => { setHovered(true); setDismissed(false) }} onMouseLeave={() => setHovered(false)}
    onFocus={() => { setFocused(true); setDismissed(false) }} onBlur={() => setFocused(false)}>
    {cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], visible && id].filter(Boolean).join(' ') || undefined })}
    <span ref={bubble} className="tooltip-bubble" id={id} role={visible ? 'tooltip' : undefined} hidden={!visible} aria-hidden={!visible}>{content}</span>
  </span>
}
