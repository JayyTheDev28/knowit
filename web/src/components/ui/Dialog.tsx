import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'

export function Dialog({ open, onClose, title, description, children, variant = 'standard' }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; variant?: 'standard' | 'navigation' }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
      if (trigger?.isConnected && trigger.getClientRects().length) trigger.focus()
      else document.getElementById('main-content')?.focus()
    }
  }, [open])
  return <dialog ref={ref} className="dialog" data-variant={variant} aria-labelledby={`${id}-title`} aria-describedby={description ? `${id}-description` : undefined}
    onCancel={event => { event.preventDefault(); onClose() }}
    onKeyDown={event => {
      if (event.key !== 'Tab') return
      const targets = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button, input, textarea, select, [tabindex]'))
        .filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length > 0)
      const first = targets[0]
      const last = targets[targets.length - 1]
      if (!first) { event.preventDefault(); return }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }}
    onClick={event => {
      if (event.target !== event.currentTarget) return
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose()
    }}>
    <div className="mb-4 flex items-start justify-between gap-4">
      <h2 id={`${id}-title`} className="pt-2 text-xl">{title}</h2>
      <Button variant="ghost" onClick={onClose} aria-label={`Close ${title.toLowerCase()}`}>Close</Button>
    </div>
    {description && <p id={`${id}-description`} className="mb-6 text-muted">{description}</p>}
    {children}
  </dialog>
}
