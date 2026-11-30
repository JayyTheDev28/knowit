import '../styles/stars.css'

export function AmbientStars({ still = false }: { still?: boolean }) {
  return <span className="ambient-stars" data-still={still || undefined} aria-hidden="true" />
}
