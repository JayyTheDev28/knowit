import type { CSSProperties } from 'react'
import { mascotAssets, type MascotMotion, type MascotVariant } from './mascot-assets'
import '../styles/mascots.css'

const sizes = { tiny: 38, small: 68, medium: 116, large: 144, feature: 216 }
const intensities = { soft: 0.6, normal: 1, playful: 1.35 }

export function Mascot({ variant, size = 'medium', mobileSize = size, placement = 'inline',
  motion = 'still', reaction, intensity = 'normal', tilt = 0, delay = 0, eager = false }: {
  variant: MascotVariant
  size?: keyof typeof sizes
  mobileSize?: keyof typeof sizes
  placement?: 'inline' | 'perch' | 'corner' | 'cover' | 'dashboard' | 'shelf' | 'empty' | 'notice'
  motion?: MascotMotion
  reaction?: 'pointer' | 'hover'
  intensity?: keyof typeof intensities
  tilt?: number
  delay?: number
  eager?: boolean
}) {
  const [sourceWidth, sourceHeight] = mascotAssets[variant]
  const width = sizes[size]
  const mobileWidth = sizes[mobileSize]
  const path = `${import.meta.env.BASE_URL}mascots/webp/${variant}`
  const widths = [160, 320, Math.min(640, sourceWidth)]
  const style = {
    '--mascot-width': `${width}px`,
    '--mascot-mobile-width': `${mobileWidth}px`,
    '--mascot-intensity': intensities[intensity],
    '--mascot-tilt': `${tilt}deg`,
    '--mascot-delay': `${delay}s`,
  } as CSSProperties

  return <span className="mascot" data-variant={variant} data-placement={placement} data-mascot-motion={motion}
    data-reaction={reaction} style={style} aria-hidden="true">
    <span className="mascot-art">
      <img src={path + '-160.webp'} srcSet={widths.map(value => `${path}-${value}.webp ${value}w`).join(', ')}
        sizes={`(max-width: 1023px) ${mobileWidth}px, ${width}px`} width={sourceWidth} height={sourceHeight}
        loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} alt="" />
    </span>
  </span>
}
