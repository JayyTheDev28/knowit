import { useEffect, useRef } from 'react'

const number = new Intl.NumberFormat()

export function AnimatedCount({ value }: { value: number }) {
  const visible = useRef<HTMLSpanElement>(null)
  const previous = useRef(0)
  useEffect(() => {
    const element = visible.current
    if (!element) return
    const from = previous.current
    previous.current = value
    const start = performance.now()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function draw(now: number) {
      if (!element) return
      const skip = document.hidden || reduced.matches || document.documentElement.dataset.motion === 'reduced'
      const progress = skip ? 1 : Math.min(1, (now - start) / 410)
      element.textContent = number.format(Math.round(from + (value - from) * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(draw)
    }
    draw(start)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <><span ref={visible} aria-hidden="true">{number.format(value)}</span><span className="sr-only">{number.format(value)}</span></>
}
