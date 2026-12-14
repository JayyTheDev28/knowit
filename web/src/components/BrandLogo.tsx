import { Link } from 'react-router'
import { useAuth } from '../auth/auth-context'

const sizes = { small: 36, medium: 48, hero: 224 } as const

export function BrandLogo({ size = 'medium', artworkOnly = false }: {
  size?: keyof typeof sizes
  artworkOnly?: boolean
}) {
  const { session } = useAuth()
  const dimension = sizes[size]
  const art = <img src={`${import.meta.env.BASE_URL}brand/knowit-logo.svg`} width={dimension} height={dimension} alt="" className="brand-art" />

  if (artworkOnly) return <div className="brand-hero" aria-hidden="true">{art}</div>

  return <Link to={session ? '/app' : '/'} className="brand" aria-label={session ? 'Knowit dashboard' : 'Knowit home'}>
    {art}
    <span>Knowit</span>
  </Link>
}
