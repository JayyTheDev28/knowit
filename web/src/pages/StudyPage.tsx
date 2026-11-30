import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'

export default function StudyPage() {
  return <>
    <PageHeading title="Study" description="Choose what to practice, then give it your attention." />
    <div className="border-t border-line"><EmptyState icon="study" mascot="tuxedo-stretching" motion="stretch" title="Your first session is ahead" description="Prepare questions in your library now. Practice sessions will be available in a later phase." action={<LinkButton to="/app/library">Visit your library</LinkButton>} /></div>
    <LinkButton variant="secondary" to="/app/study/session">Preview the study space</LinkButton>
  </>
}
