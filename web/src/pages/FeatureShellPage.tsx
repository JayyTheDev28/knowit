import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'

const content = {
  planner: { title: 'Study planner', intro: 'Make a little room for what you want to learn.', empty: 'No study plans yet', description: 'Exam dates and flexible study plans will be available in a later update. For now, explore where your study materials will live.', action: 'Explore the library', to: '/app/library' },
  bookmarks: { title: 'Bookmarks', intro: 'Keep the questions you want to revisit within reach.', empty: 'No bookmarked questions yet', description: 'When reviewing is available, you’ll be able to save questions here. There are no saved bookmarks in this preview.', action: 'Visit your library', to: '/app/library' },
  progress: { title: 'Progress', intro: 'A clearer view of what you’ve practiced and what needs another look.', empty: 'Your progress will grow with your practice', description: 'No learning activity has been recorded. Accuracy, review history, and topic progress will appear here when study sessions are available.', action: 'Explore the study area', to: '/app/study' },
  achievements: { title: 'Achievements', intro: 'A place to recognize your own learning milestones.', empty: 'Your milestones are still ahead', description: 'Achievements will reflect completed study activity. Nothing is earned or tracked in this preview, and learning will never be locked behind achievements.', action: 'Explore the study area', to: '/app/study' },
} as const

const artwork = {
  planner: { mascot: 'tuxedo-laptop', motion: 'sway' },
  bookmarks: { mascot: 'tabby-reading', motion: 'sway' },
  progress: { mascot: 'tuxedo-thinking', motion: 'float' },
  achievements: { mascot: 'tabby-celebrating', motion: 'hop' },
} as const

export default function FeatureShellPage({ feature }: { feature: keyof typeof content }) {
  const page = content[feature]
  return <><PageHeading title={page.title} description={page.intro} /><div className="border-t border-line"><EmptyState icon={feature} {...artwork[feature]} title={page.empty} description={page.description} action={<LinkButton to={page.to} variant="secondary">{page.action}</LinkButton>} /></div></>
}
