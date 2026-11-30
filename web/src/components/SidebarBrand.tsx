import { BrandLogo } from './BrandLogo'
import { Icon } from './Icon'

export function SidebarBrand({ compact, onToggle }: { compact: boolean; onToggle: () => void }) {
  return <div className="sidebar-brand"><BrandLogo size="small" />
    <button type="button" className="sidebar-toggle" aria-label={compact ? 'Widen sidebar' : 'Narrow sidebar'} onClick={onToggle}><Icon name="sidebar" size={18} /></button>
  </div>
}
