import type { CSSProperties } from 'react'
import { NavLink, useLocation } from 'react-router'
import { Icon, type IconName } from './Icon'

export type Section = readonly [path: string, label: string, icon: IconName]

export function SectionNavigation({ label, sections, onNavigate }: {
  label: string; sections: readonly Section[]; onNavigate?: () => void
}) {
  const { pathname } = useLocation()
  const active = sections.findIndex(([path], index) => pathname === path || (index > 0 && pathname.startsWith(path + '/')))
  return <nav aria-label={label} className="section-nav" data-active={active >= 0} style={{ '--selected': active } as CSSProperties}>
    {sections.map(([path, name, icon], index) => <NavLink to={path} key={path} end={index === 0} title={name} onClick={onNavigate}>
      <Icon name={icon} /><span>{name}</span>
    </NavLink>)}
  </nav>
}
