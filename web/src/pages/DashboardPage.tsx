import { Link } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { DashboardScene } from '../components/DashboardScene'
import { Icon, type IconName } from '../components/Icon'
import { LinkButton } from '../components/ui/Button'
import { EmptyState, LoadingState, ErrorState } from '../components/ui/States'
import { useAuth } from '../auth/auth-context'

import { SessionHistory } from '../study/StudySetup'
import { library, useResource } from '../library/data'

const destinations: { path: string; title: string; description: string; icon: IconName }[] = [
  { path: '/app/study', title: 'Study', description: 'Explore the focused study space.', icon: 'study' },
  { path: '/app/planner', title: 'Study planner', description: 'See where upcoming plans will live.', icon: 'planner' },
  { path: '/app/bookmarks', title: 'Bookmarks', description: 'A place for questions to revisit.', icon: 'bookmarks' },
]

export default function DashboardPage() {
  const { account } = useAuth()
  const { data, error, refresh } = useResource(library)
  const recent = data?.items.filter(r=>!r.archived_at).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).slice(0,5)
  return <>
    <DashboardScene variant="desk"><PageHeading title="Your study space" description={account?.profile?.display_name ? `Welcome back, ${account.profile.display_name}. Your journal opens here.` : 'A home for the subjects you want to remember.'} /></DashboardScene>
    {account?.profile && !account.profile.display_name && <p className="mb-5 text-sm text-muted">You can add a display name in <Link className="text-link" to="/app/settings">Settings</Link>.</p>}
    <div className="desk-grid">
      <section>{error ? <ErrorState description={error} onRetry={refresh}/> : !data ? <LoadingState/> : <>
        <div className="material-tools"><h2>Personal library</h2><LinkButton to="/app/reviewers/new">Create reviewer</LinkButton></div>
        <p>{data.items.length} reviewers ? {data.groups.length} folders</p>
        {recent?.length ? <><h3 className="mt-5">Recently edited</h3><ul className="journal-rows">{recent.map(r=><li key={r.id}><Link to={'/app/reviewers/'+r.id}>{r.title}</Link><small>{new Date(r.updated_at).toLocaleDateString()}</small></li>)}</ul></> :
        <EmptyState title="Start with your library" description="Create a reviewer or open your library to organize your materials." action={<LinkButton to="/app/library">Explore your library</LinkButton>}/>}
        {!!data.groups.length && <><h3 className="mt-5">Folders</h3><ul className="journal-rows">{data.groups.map(f=><li key={f.id}><Link to={'/app/library?folder='+f.id}>{f.name}</Link></li>)}</ul></>}
      </>}</section>
      <section className="desk-index"><h2>In your journal</h2>{destinations.map(item => <Link key={item.path} to={item.path}><Icon name={item.icon}/><span><strong>{item.title}</strong><small>{item.description}</small></span></Link>)}</section>
    </div>
    <SessionHistory completedOnly/>
  </>
}
