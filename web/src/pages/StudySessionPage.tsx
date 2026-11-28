import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'

export default function StudySessionPage() {
  return <>
    <PageHeading title="Room to focus" description="Your questions will take center stage here, with navigation kept out of the way." />
    <div className="border-t border-line"><EmptyState title="No session in progress" description="This is a preview of the study layout. Sessions and answer recording are not available yet." action={<LinkButton to="/app/study" variant="secondary">Return to study</LinkButton>} /></div>
  </>
}
