import { SectionNavigation, type Section } from './SectionNavigation'

const navigation = [
  ['/app', 'Home', 'home'], ['/app/library', 'My library', 'library'], ['/app/study', 'Study', 'study'],
  ['/app/planner', 'Study planner', 'planner'], ['/app/bookmarks', 'Bookmarks', 'bookmarks'],
  ['/app/progress', 'Progress', 'progress'], ['/app/achievements', 'Achievements', 'achievements'], ['/app/settings', 'Settings', 'settings'],
] as const satisfies readonly Section[]

export function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return <SectionNavigation label="Application" sections={navigation} onNavigate={onNavigate} />
}
