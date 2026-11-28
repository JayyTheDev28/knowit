import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Toast } from '../components/ui/Toast'
import { ToastContext, type ToastOptions } from './toast-context'

type Notice = { id: number; message: string; tone: 'neutral' | 'error'; duration: number }
export function ToastProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([])
  const sequence = useRef(0)
  const dismiss = useCallback((id: number) => setNotices(current => current.filter(item => item.id !== id)), [])
  const notify = useCallback((message: string, options: ToastOptions = {}) => {
    const notice: Notice = { id: ++sequence.current, message, tone: options.tone ?? 'neutral', duration: Math.max(0, options.duration ?? 6000) }
    setNotices(current => [...current, notice])
  }, [])
  return <ToastContext value={notify}>
    {children}
    <section className="toast-stack" aria-label="Notifications">
      {notices.slice(0, 3).map(notice => <Toast key={notice.id} {...notice} onDismiss={dismiss} />)}
    </section>
  </ToastContext>
}
