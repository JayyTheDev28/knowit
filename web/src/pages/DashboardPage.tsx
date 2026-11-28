import { Link } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'
import { useAuth } from '../auth/auth-context'

export default function DashboardPage() {
  const { account } = useAuth()
  return <>
    <PageHeading title="Your study space" description="A home for your reviewers and the next thing you want to learn." />
    {account?.profile && !account.profile.display_name && <p className="mb-5 text-sm text-muted">
      Add a display name in <Link className="text-link" to="/app/settings">Settings</Link> when you’re ready.
    </p>}
    <div className="border-y border-line">
      <EmptyState title="Your learning starts with a reviewer" description="There’s no study activity to show in this preview. When saving and studying become available, you’ll find your recent materials and due reviews here." action={<LinkButton to="/app/library">Explore your library</LinkButton>} />
    </div>
    <section className="mt-9 max-w-2xl"><h2 className="text-xl">Find your way around</h2>
      <dl className="mt-4 divide-y divide-line">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-4"><dt><Link className="text-link" to="/app/study">Study</Link></dt><dd className="text-sm text-muted">A place for your future review sessions.</dd></div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-4"><dt><Link className="text-link" to="/app/planner">Study planner</Link></dt><dd className="text-sm text-muted">Make space for the subjects that matter to you.</dd></div>
      </dl>
    </section>
  </>
}
