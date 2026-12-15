import { DeskSummary } from '../insights/DeskSummary'
import { Link } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { DashboardScene } from '../components/DashboardScene'
import { LinkButton } from '../components/ui/Button'
import { EmptyState, LoadingState, ErrorState } from '../components/ui/States'
import { useAuth } from '../auth/auth-context'

import { useSchedule } from '../study/useSchedule'
import { dueCount, selectCards } from '../study/learning'
import { SessionHistory } from '../study/StudySetup'
import { Icon } from '../components/Icon'
import { quantity, useLibrary } from '../library/data'

import { FolderShelf, Notebook } from '../library/StudyMaterials'

export default function DashboardPage() {
  const { account } = useAuth()
  const { data, error, refresh, updateBook } = useLibrary()
  const {data:schedule}=useSchedule()
  const recent = data?.items.filter(r=>!r.archived_at).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).slice(0,3)
  return <>
    <DashboardScene variant="desk"><PageHeading title="Your study space" description={account?.profile?.display_name ? `Welcome back, ${account.profile.display_name}.` : undefined} />
      {data && <div className="desk-totals">
        <span><Icon name="folder"/>{quantity(data.groups.length,'folder')}</span>
        <span><Icon name="library"/>{quantity(data.items.length,'reviewer')}</span>
        <span><Icon name="layers"/>{quantity(data.items.reduce((n,r)=>n+(r.questions[0]?.count??0),0),'question')}</span>
      </div>}
    </DashboardScene>
    <div className="desk-grid desk-overview">
      <section>{error ? <ErrorState description={error} onRetry={refresh}/> : !data ? <LoadingState/> : <>
        <header className="material-tools"><h2>Personal library</h2><Link className="text-link" to="/app/library">Open library</Link></header>
        {!!data.groups.length && <FolderShelf groups={data.groups.slice(0,4)} items={data.items} schedule={schedule}/>}
        {recent?.length ? <><h3>Recently edited</h3><div className="reviewer-collection grid">{recent.map(r=><Notebook cards={schedule?.byBook.get(r.id)} onUpdate={updateBook} key={r.id} item={r} folder={data.groups.find(f=>f.id===r.folder_id)?.name}/>)}</div></> :
        <EmptyState title="Start with your library" description="Collect a few questions in your first reviewer." action={<LinkButton to="/app/reviewers/new">Create reviewer</LinkButton>}/>}
      </>}</section>
      <aside className="desk-agenda">
        <Link className="daily-link" to="/app/review"><Icon name="study"/><span>Daily review
          {schedule && <small>{dueCount(schedule.cards)} due · {selectCards(schedule.cards,'fresh').length} new</small>}</span>
          <strong>Smart Learn</strong>
        </Link><div className="material-tools"><LinkButton to="/app/study"><Icon name="study"/>Start studying</LinkButton></div><DeskSummary/><SessionHistory unfinished/><SessionHistory completedOnly/>
      <nav aria-label="Study shortcuts"><Link to="/app/bookmarks"><Icon name="bookmarks"/>Bookmarks</Link><Link to="/app/library"><Icon name="folder"/>All folders</Link></nav></aside>
    </div>
  </>
}
