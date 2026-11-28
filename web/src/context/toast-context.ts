import { createContext, useContext } from 'react'

export type ToastOptions = { tone?: 'neutral' | 'error'; duration?: number }
export const ToastContext = createContext<((message: string, options?: ToastOptions) => void) | null>(null)
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast requires ToastProvider')
  return context
}
