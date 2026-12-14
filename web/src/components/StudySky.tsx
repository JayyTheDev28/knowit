import { useId, type ReactNode } from 'react'
import { Valley } from './Valley'
import { AmbientStars } from './AmbientStars'

type Variant = 'cover' | 'auth'

function SkyLayer({ variant, name, children }: { variant: Variant; name: string; children: ReactNode }) {
  return <div className={name}><svg viewBox={variant === 'auth' ? '665 0 480 500' : '0 0 1200 500'} preserveAspectRatio="xMidYMax slice" focusable="false">{children}</svg></div>
}

/** Account pages retain their compact atlas behind the sign-in form. */
export function StudySky({ variant = 'cover' }: { variant?: 'cover' | 'auth' }) {
  const id = useId().replace(/:/g, '')
  if (variant === 'auth') return <div className="study-sky sky-auth" aria-hidden="true">
    <SkyLayer variant={variant} name="atlas-grid">
      <defs><pattern id={id + 'grid'} width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0v25" fill="none" stroke="currentColor" opacity=".19" /></pattern></defs>
      <path d="M660 0h500v500H660z" fill={`url(#${id}grid)`} />
    </SkyLayer>
    <AmbientStars />
    <SkyLayer variant={variant} name="atlas-orbit">
      <g fill="none" stroke="currentColor" transform="rotate(-32 910 345)">
        <ellipse cx="910" cy="345" rx="197" ry="83" /><ellipse cx="910" cy="345" rx="212" ry="93" strokeDasharray="2 6" />
        <ellipse cx="910" cy="345" rx="150" ry="133" strokeOpacity=".5" />
        <circle cx="713" cy="345" r="7" fill="currentColor"/><circle cx="1052" cy="287" r="3.5" fill="currentColor"/>
      </g>
    </SkyLayer>
  </div>
  return <Valley/>
}
