import { useState } from 'react'
import { Icon } from './Icon'

export function MotionToggle() {
  const [paused, setPaused] = useState(() => document.documentElement.dataset.motion === 'reduced')
  return <button type="button" className="motion-toggle" aria-label={paused ? 'Resume scenery animation' : 'Pause scenery animation'} onClick={() => {
    const value = paused ? 'system' : 'reduced'
    document.documentElement.dataset.motion = value
    try { localStorage.setItem('knowit-motion', value) } catch { /* Keep the current document preference. */ }
    setPaused(!paused)
  }}><Icon name={paused ? 'play' : 'pause'} size={16}/></button>
}
