import type { ComponentProps } from 'react'
import { Link, type LinkProps } from 'react-router'

type StyleProps = { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'normal' | 'large' }

export function Button({ variant = 'primary', size = 'normal', loading = false, loadingLabel = 'Working...', disabled, children, className = '', type = 'button', ...props }: ComponentProps<'button'> & StyleProps & { loading?: boolean; loadingLabel?: string }) {
  return <button {...props} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={`btn btn-${variant} ${size === 'large' ? 'btn-large' : ''} ${className}`}>
    {loading && <span className="spinner" aria-hidden="true" />}
    {loading ? loadingLabel : children}
  </button>
}

export function LinkButton({ variant = 'primary', size = 'normal', className = '', ...props }: LinkProps & StyleProps) {
  return <Link {...props} className={`btn btn-${variant} ${size === 'large' ? 'btn-large' : ''} ${className}`} />
}
