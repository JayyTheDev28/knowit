import { Link } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { bookmarks, useResource } from '../library/data'
import { EmptyState, LoadingState, ErrorState } from '../components/ui/States'
import { LinkButton } from '../components/ui/Button'

export default function BookmarksPage() {
  const {data,error,refresh}=useResource(bookmarks)
  return <><PageHeading title="Bookmarks" description="Open a saved question in its reviewer."/>
    {error?<ErrorState description={error} onRetry={refresh}/>:!data?<LoadingState/>:data.length?<ul className="journal-rows">{data.map(q=><li key={q.id}>
      <Link to={'/app/reviewers/'+q.reviewer_id+'?question='+q.id}>{q.prompt}</Link><small>{q.reviewers?.title}</small></li>)}</ul>:
    <EmptyState title="No bookmarked questions yet" description="Bookmark a question in the editor to find it here." mascot="tabby-reading" action={<LinkButton to="/app/library">Visit your library</LinkButton>}/>}</>
}
