import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'

export default function StudyPage() {
  return <>
    <PageHeading title="Study" description="Choose what to practice, then give it your attention." />
    <div className="border-t border-line"><EmptyState title="Your first session is ahead" description="Study sessions will start with questions from your library. There are no saved reviewers or active sessions in this preview." action={<LinkButton to="/app/library">Visit your library</LinkButton>} /></div>
    <LinkButton variant="secondary" to="/app/study/session">Preview the study space</LinkButton>
  </>
}
