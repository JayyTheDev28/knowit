import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'

export default function LibraryPage() {
  return <>
    <div className="flex flex-wrap items-start justify-between gap-4"><PageHeading title="My library" description="Your subjects, questions, and explanations in one place." /><LinkButton to="/app/reviewers/new">Create reviewer</LinkButton></div>
    <div className="border-t border-line"><EmptyState title="A fresh page for your learning" description="There are no reviewers in this preview. Creating and saving materials will be available in a later update. You can take a look at the editor layout now." action={<LinkButton variant="secondary" to="/app/reviewers/new">Preview the editor</LinkButton>} /></div>
  </>
}
