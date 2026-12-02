import { useState } from 'react'
import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { Select } from '../components/ui/Fields'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States'
import { summaries, useResource } from '../library/data'
import { SessionHistory, StudySetup } from '../study/StudySetup'

export default function StudyPage() {
  const {data,error,refresh}=useResource(summaries)
  const [chosen,setChosen]=useState('')
  const id=chosen || data?.find(r=>!r.archived_at)?.id || data?.[0]?.id
  return <div className="practice-home"><PageHeading title="Study" description="Choose a reviewer and practice the questions you want to remember."/>
    {error?<ErrorState description={error} onRetry={refresh}/>:!data?<LoadingState/>:!data.length?<EmptyState title="Your first session starts with a reviewer" description="Add questions to your library, then choose how to practice them." mascot="tuxedo-stretching" action={<LinkButton to="/app/library">Visit your library</LinkButton>}/>:
    <><Select id="study-reviewer" label="Reviewer" value={id} onChange={e=>setChosen(e.target.value)}>{data.map(r=><option key={r.id} value={r.id}>{r.title}{r.archived_at?' (archived)':''}</option>)}</Select>{id && <StudySetup key={id} id={id}/>}</>}
    <SessionHistory/></div>
}
