import { useEffect, useRef, useState } from 'react'
import { authMessage } from './auth-utils'

export function useAuthAction() {
  const lock = useRef(false)
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    function restore(event: PageTransitionEvent) {
      if (event.persisted) { lock.current = false; setPending(null) }
    }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])

  async function run(key: string, action: () => Promise<void>, holdOnSuccess = false) {
    if (lock.current) return
    lock.current = true
    setPending(key)
    setError('')
    let hold = false
    try { await action(); hold = holdOnSuccess }
    catch (error) { setError(authMessage(error)) }
    finally { if (!hold) { lock.current = false; setPending(null) } }
  }
  return { pending, error, setError, run }
}
