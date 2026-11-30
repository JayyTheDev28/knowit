import { useId, type ReactNode } from 'react'
import { AmbientStars } from './AmbientStars'

type Variant = 'cover' | 'auth'

function SkyLayer({ variant, name, children }: { variant: Variant; name: string; children: ReactNode }) {
  return <div className={name}><svg viewBox={variant === 'auth' ? '665 0 480 500' : '0 0 1200 500'} preserveAspectRatio="xMidYMax slice" focusable="false">{children}</svg></div>
}

/** An engraved landscape made of three independently moving contours. */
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
  return <div className={`study-sky sky-${variant}`} aria-hidden="true">
    <SkyLayer variant={variant} name="sky-base">
      <defs>
        <linearGradient id={id + 'sky'} x2=".85" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="var(--sky-high)" /><stop offset=".54" stopColor="var(--sky-mid)" /><stop offset="1" stopColor="var(--sky-low)" />
        </linearGradient>
        <pattern id={id + 'hatch'} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(23)">
          <path d="M0 0v6" stroke="var(--sky-etch)" strokeOpacity=".43" strokeWidth="1.6" />
        </pattern>
        <path id={id + 'ridge'} d="M-100 500V416Q75 323 190 389T438 412Q573 362 653 384T876 367Q1009 289 1110 313T1300 270V530Z" />
      </defs>
      <path fill={`url(#${id}sky)`} d="M0 0h1200v500H0z" />
    </SkyLayer>
    <AmbientStars />
    <SkyLayer variant={variant} name="sky-disc">
        <circle cx="910" cy="204" r="139" fill="var(--sky-sun)" />
        <circle cx="910" cy="204" r="148" fill="none" stroke="var(--sky-orbit)" strokeDasharray="1 6" />
        <ellipse cx="910" cy="204" rx="224" ry="67" transform="rotate(-27 910 204)" fill="none" stroke="var(--sky-orbit)" />
        <circle cx="1106" cy="107" r="4.5" fill="var(--sky-orbit)" />
    </SkyLayer>
    <SkyLayer variant={variant} name="sky-far"><path fill="var(--sky-far)" d="M-100 352q130-65 250-2t236-9q113-77 244-20t223-28q102-94 245-45t202-39v325H-100Z"/>
        <path fill="var(--sky-middle)" d="M-100 405q120-85 264-37t234 18q99-34 175-24t221-26q135-78 258-52t248-35v284H-100Z"/>
    </SkyLayer>
    <SkyLayer variant={variant} name="sky-near"><use href={'#'+id+'ridge'} fill="var(--sky-near)"/><use href={'#'+id+'ridge'} fill={`url(#${id}hatch)`} /></SkyLayer>
  </div>
}
