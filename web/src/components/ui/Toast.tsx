import { useEffect, useRef, useState } from 'react'
import { Button } from './Button'
import { Mascot } from '../Mascot'

export function Toast({ id, message, tone, duration, onDismiss }: { id: number; message: string; tone: 'neutral' | 'error'; duration: number; onDismiss: (id: number) => void }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const [closing, setClosing] = useState(false)
  const remaining = useRef(duration)
  const lastFocus = useRef<HTMLElement | null>(null)

  function dismiss() {
    if (focused) {
      const target = lastFocus.current?.isConnected ? lastFocus.current : document.getElementById('main-content')
      target?.focus()
    }
    setClosing(true)
  }
  useEffect(() => {
    const change = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', change)
    return () => document.removeEventListener('visibilitychange', change)
  }, [])
  useEffect(() => {
    // Errors and explicitly persistent messages remain until dismissed.
    if (closing || hovered || focused || hidden || duration === 0 || tone === 'error') return
    const started = Date.now()
    const timer = window.setTimeout(() => setClosing(true), remaining.current)
    return () => { clearTimeout(timer); remaining.current = Math.max(0, remaining.current - (Date.now() - started)) }
  }, [closing, hovered, focused, hidden, duration, tone])
  useEffect(() => {
    if (!closing) return
    // Remove the notice even if the browser cancels or skips its animation.
    const fallback = window.setTimeout(() => onDismiss(id), 250)
    return () => clearTimeout(fallback)
  }, [closing, onDismiss, id])

  return <div className="toast" data-closing={closing || undefined} inert={closing}
    onAnimationEnd={event => { if (closing && event.target === event.currentTarget && event.animationName === 'toast-out') onDismiss(id) }}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={event => {
      if (event.relatedTarget instanceof HTMLElement && !event.currentTarget.contains(event.relatedTarget)) lastFocus.current = event.relatedTarget
      setFocused(true)
    }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
    <div className="toast-message">
      {tone === 'neutral' && <Mascot variant="tabby-celebrating" size="tiny" placement="notice" motion="peek" intensity="playful" />}
      <p role={tone === 'error' ? 'alert' : 'status'} className={tone === 'error' ? 'text-sm text-danger' : 'text-sm'}>{message}</p>
    </div>
    <Button variant="ghost" aria-label={`Dismiss notification: ${message}`} onClick={dismiss}>Dismiss</Button>
  </div>
}
