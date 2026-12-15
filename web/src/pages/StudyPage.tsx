import { useSearchParams } from 'react-router'
import { useState } from 'react'
import { Cover } from '../library/StudyMaterials'
import { Mascot } from '../components/Mascot'
import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { Select } from '../components/ui/Fields'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States'
import { quantity, summaries, useResource } from '../library/data'
import { SessionHistory, StudySetup } from '../study/StudySetup'

export default function StudyPage() {
  const {data,error,refresh}=useResource(summaries)
  const [params]=useSearchParams()
  const requested=params.get('reviewer')
  const [chosen,setChosen]=useState('')
  const id=chosen || data?.find(r=>r.id===requested)?.id || data?.find(r=>!r.archived_at)?.id || data?.[0]?.id
  return <div className="practice-home"><div className="study-title" data-mascot-host><PageHeading title="Study"/><Mascot variant="tabby-loaf" size="small" motion="breathe" reaction="hover"/></div>
    <div className="review-shortcut"><LinkButton to={id && (chosen||requested)?'/app/review?reviewer='+id:'/app/review'}>Smart Learn</LinkButton><span>Daily reviews and extra practice</span></div>
    {error?<ErrorState description={error} onRetry={refresh}/>:!data?<LoadingState/>:!data.length?<EmptyState title="Your first session starts with a reviewer" description="Add questions to your library, then choose how to practice them." mascot="tuxedo-stretching" action={<LinkButton to="/app/library">Visit your library</LinkButton>}/>:
    <><section className="choose-reviewer"><div className="material-tools">
      <h2><span>1</span> Choose a reviewer</h2>
      <Select id="study-reviewer" label="Jump to reviewer" value={id} onChange={e=>setChosen(e.target.value)}>{data.map(r=><option key={r.id} value={r.id}>{r.title}{r.archived_at?' (archived)':''}</option>)}</Select></div>
      <div className="study-shelf" role="group" aria-label="Notebooks">
        {data.map(item=><button type="button" key={item.id} aria-pressed={item.id===id}
          ref={node=>{if(node && item.id===id && node.parentElement)node.parentElement.scrollLeft=node.offsetLeft-8}}
          onClick={()=>setChosen(item.id)}><Cover subject={item.folder_id??item.id} title={item.title}
            folder={item.archived_at?'Archived':quantity(item.questions[0]?.count??0,'question')}/></button>)}
      </div></section>{id && <StudySetup key={id} id={id}/>}</>}
    <SessionHistory/></div>
}
