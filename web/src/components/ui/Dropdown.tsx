import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../Icon'
import { Button } from './Button'

type Action = { label: string; onSelect: () => void; disabled?: boolean }

/** Action menu, not a replacement for a native form select. */
export function Dropdown({ label, items, disabled = false, placement = 'bottom', triggerClassName }: {
  label: ReactNode; items: Action[]; disabled?: boolean; placement?: 'top' | 'bottom'; triggerClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const lastOnOpen = useRef(false)
  const id = useId()
  useLayoutEffect(() => {
    if (!open) return
    const position = () => {
      const element = menu.current
      if (!element) return
      element.style.left = ''
      element.style.right = ''
      const bounds = element.getBoundingClientRect()
      if (bounds.left < 12) { element.style.left = '0'; element.style.right = 'auto' }
      element.style.maxHeight = `${Math.max(120, window.innerHeight - 24)}px`
      element.style.overflowY = 'auto'
    }
    position()
    const buttons = menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
    if (buttons?.length) buttons[lastOnOpen.current ? buttons.length - 1 : 0].focus()
    else menu.current?.focus()
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    window.addEventListener('resize', position)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', position)
    }
  }, [open])

  function close() { setOpen(false); trigger.current?.focus() }

  return <div className="relative inline-block" ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <Button ref={trigger} variant="ghost" className={triggerClassName} disabled={disabled} id={`${id}-trigger`} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={() => { lastOnOpen.current = false; setOpen(!open) }}
      onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault(); lastOnOpen.current = event.key === 'ArrowUp'; setOpen(true)
        }
      }}>{label}<Icon name="down" size={16}/></Button>
    <div ref={menu} id={id} role={open ? 'menu' : undefined} hidden={!open} inert={!open} tabIndex={-1} aria-labelledby={open ? `${id}-trigger` : undefined} className="dropdown-menu" data-side={placement} onKeyDown={event => {
      const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
      const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return }
      if (event.key === 'Tab') { requestAnimationFrame(() => setOpen(false)); return }
      let next: number | undefined
      if (event.key === 'ArrowDown') next = (current + 1) % buttons.length
      if (event.key === 'ArrowUp') next = (current - 1 + buttons.length) % buttons.length
      if (event.key === 'Home') next = 0
      if (event.key === 'End') next = buttons.length - 1
      if (next !== undefined) { event.preventDefault(); buttons[next]?.focus() }
      else if (event.key.length === 1 && /\S/.test(event.key)) {
        const ordered = [...buttons.slice(current + 1), ...buttons.slice(0, current + 1)]
        ordered.find(button => button.textContent?.toLowerCase().startsWith(event.key.toLowerCase()))?.focus()
      }
    }}>
      {items.map(item => <button key={item.label} type="button" role={open ? 'menuitem' : undefined} tabIndex={-1} className="menu-item" disabled={item.disabled} onClick={() => { close(); item.onSelect() }}>{item.label}</button>)}
    </div>
  </div>
}
