import type { ReactNode } from 'react'
import { Button } from './Button'
import { Icon, type IconName } from '../Icon'
import { Mascot } from '../Mascot'
import type { MascotMotion, MascotVariant } from '../mascot-assets'

export function LoadingState({ label = 'Loading your content...' }: { label?: string }) {
  return <div className="state-block loading-state flex items-center gap-3 text-muted" role="status">
    <span className="spinner shrink-0" aria-hidden="true" />{label}
    <Mascot variant="tabby-sitting" size="tiny" motion="bounce" />
  </div>
}

export function EmptyState({ title, description, action, icon = 'book', mascot, motion = 'breathe' }: {
  title: string; description: string; action: ReactNode; icon?: IconName; mascot?: MascotVariant; motion?: MascotMotion
}) {
  return <section className="state-block empty-state grid gap-3" data-mascot-host>
    <div className="empty-state-heading">
      <div className="paper-symbol" aria-hidden="true"><Icon name={icon} size={29} /></div>
      {mascot && <Mascot variant={mascot} size="medium" mobileSize="small" placement="empty" motion={motion} reaction="hover" />}
    </div>
    <h2 className="text-xl">{title}</h2>
    <p className="text-muted">{description}</p>
    <div className="mt-2">{action}</div>
  </section>
}

export function ErrorState({ title = 'Something could not be loaded', description, onRetry, retrying = false }: { title?: string; description: string; onRetry: () => void; retrying?: boolean }) {
  return <section className="state-block"><div role="alert"><h2 className="text-xl">{title}</h2><p className="mt-3 text-muted">{description}</p></div><Button className="mt-6" variant="secondary" loading={retrying} loadingLabel="Trying again..." onClick={onRetry}>Try again</Button></section>
}
