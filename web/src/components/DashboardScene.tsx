import { useId, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { PaperLandscape } from './PaperLandscape'
import { usePointerDepth } from './use-pointer-depth'
import { MotionToggle } from './MotionToggle'
import { AmbientStars } from './AmbientStars'
import { Mascot } from './Mascot'
import { mascotForVisit } from './mascot-assets'

export function DashboardScene({ variant, children }: { variant: 'desk' | 'ledger'; children: ReactNode }) {
  const ref = usePointerDepth<HTMLDivElement>()
  const id = useId()
  const { key } = useLocation()
  const desk = variant === 'desk'
  const mascot = desk ? mascotForVisit(['tabby-reading', 'tuxedo-winking', 'tabby-sitting'], key) : 'tuxedo-laptop'
  return <div className={`dashboard-scene scene-${variant}`} ref={ref} data-mascot-host>
    <AmbientStars />
    <div className="scene-print" aria-hidden="true"><div className="scene-drift">
      {desk ? <PaperLandscape print="leaf"/> : <svg viewBox="0 0 480 180" preserveAspectRatio="xMaxYMid slice" focusable="false">
          <defs><pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 4V0h4" fill="none" stroke="currentColor" /></pattern></defs>
          <path fill={`url(#${id})`} d="M0 0h480v180H0z" />
          <g fill="none" stroke="currentColor"><circle cx="378" cy="64" r="47" /><circle cx="378" cy="64" r="63" strokeDasharray="2 5" /><path d="M298 64h29m100 0h31M378 0v22m0 84v31" /></g>
      </svg>}
    </div></div>
    <div className="scene-copy">{children}</div>
    <div className="dashboard-cast">
      <Mascot variant={mascot} size={desk ? 'large' : 'medium'} mobileSize="small"
        placement="dashboard" motion={desk ? 'float' : 'breathe'} reaction="pointer" intensity={desk ? 'playful' : 'soft'}
        tilt={desk ? -5 : 0} />
    </div>
    <MotionToggle />
  </div>
}
