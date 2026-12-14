import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'

const content = {
  planner: { title: 'Study planner', empty: 'No study plans yet', description: 'Planning isn’t available yet. Your reviewers are ready in the library.', action: 'Explore the library', to: '/app/library' },
  bookmarks: { title: 'Bookmarks', empty: 'No bookmarked questions yet', description: 'When reviewing is available, you’ll be able to save questions here. There are no saved bookmarks in this preview.', action: 'Visit your library', to: '/app/library' },
  progress: { title: 'Progress', empty: 'Your progress will grow with your practice', description: 'Find your completed sessions in Study.', action: 'Explore the study area', to: '/app/study' },
  achievements: { title: 'Achievements', empty: 'Your milestones are still ahead', description: 'Review a recent session or start another round.', action: 'Explore the study area', to: '/app/study' },
} as const

const artwork = {
  planner: { mascot: 'tuxedo-laptop', motion: 'sway' },
  bookmarks: { mascot: 'tabby-reading', motion: 'sway' },
  progress: { mascot: 'tuxedo-thinking', motion: 'float' },
  achievements: { mascot: 'tabby-celebrating', motion: 'hop' },
} as const

export default function FeatureShellPage({ feature }: { feature: keyof typeof content }) {
  const page = content[feature]
  return <><PageHeading title={page.title} /><div className="preview-leaf"><EmptyState icon={feature} {...artwork[feature]} title={page.empty} description={page.description} action={<LinkButton to={page.to} variant="secondary">{page.action}</LinkButton>} /></div></>
}
