import { useState } from 'react'
import { Icon } from './Icon'

export function MotionToggle({ showLabel = false }: { showLabel?: boolean }) {
  const [paused, setPaused] = useState(() => document.documentElement.dataset.motion === 'reduced')
  const label = paused ? 'Resume scenery' : 'Pause scenery'
  return <button type="button" className={showLabel ? 'motion-toggle btn btn-secondary' : 'motion-toggle'} aria-label={`${label} animation`} onClick={() => {
    const value = paused ? 'system' : 'reduced'
    document.documentElement.dataset.motion = value
    try { localStorage.setItem('knowit-motion', value) } catch { /* Keep the current document preference. */ }
    setPaused(!paused)
  }}><Icon name={paused ? 'play' : 'pause'} size={16}/>{showLabel && label}</button>
}
