import { NavLink } from 'react-router'

const navigation = [
  ['/app', 'Home'], ['/app/library', 'My library'], ['/app/study', 'Study'],
  ['/app/planner', 'Study planner'], ['/app/bookmarks', 'Bookmarks'],
  ['/app/progress', 'Progress'], ['/app/achievements', 'Achievements'], ['/app/settings', 'Settings'],
] as const

export function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return <nav aria-label="Application"><ul className="mobile-nav-list">
    {navigation.map(([to, label]) => <li key={to}><NavLink className="nav-link" end={to === '/app'} to={to} onClick={onNavigate}>{label}</NavLink></li>)}
  </ul></nav>
}
