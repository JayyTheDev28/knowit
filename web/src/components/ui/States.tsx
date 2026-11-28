import type { ReactNode } from 'react'
import { Button } from './Button'

export function LoadingState({ label = 'Loading your content...' }: { label?: string }) {
  return <div className="state-block flex items-center gap-3 text-muted" role="status"><span className="spinner" aria-hidden="true" />{label}</div>
}

export function EmptyState({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return <section className="state-block empty-state grid gap-3">
    <h2 className="text-xl">{title}</h2>
    <p className="text-muted">{description}</p>
    <div className="mt-2">{action}</div>
  </section>
}

export function ErrorState({ title = 'Something could not be loaded', description, onRetry, retrying = false }: { title?: string; description: string; onRetry: () => void; retrying?: boolean }) {
  return <section className="state-block"><div role="alert"><h2 className="text-xl">{title}</h2><p className="mt-3 text-muted">{description}</p></div><Button className="mt-6" variant="secondary" loading={retrying} loadingLabel="Trying again..." onClick={onRetry}>Try again</Button></section>
}
