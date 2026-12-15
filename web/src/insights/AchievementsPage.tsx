import { useState } from 'react'
import { Mascot } from '../components/Mascot'
import { PageHeading } from '../components/PageHeading'
import { Dialog } from '../components/ui/Dialog'
import { ErrorState,LoadingState } from '../components/ui/States'
import { AnimatedCount } from '../components/AnimatedCount'
import { useResource } from '../library/data'
import { tutorialAction } from '../tutorials/guides'
import { TutorialHint } from '../tutorials/TutorialSurface'
import { designs,groups,type Award } from './catalog'
import { milestones } from './data'
import { Collectible } from './Collectible'

function status(a:Award){
  return a.earned?'Earned':a.amount?a.amount+' of '+a.goal:'Locked'
}
export default function AchievementsPage(){
  const {data,error,refresh}=useResource(milestones)
  const [filter,setFilter]=useState('All')
  const [chosen,setChosen]=useState<Award>()
  const items=data?.filter(a=>designs[a.code])??[]
  const earned=items.filter(a=>a.earned).length
  const visible=items.filter(a=>filter==='All'||(filter==='Earned'?a.earned:!a.earned))
  return <div className="insights collection">
    <header className="material-tools">
      <div className="study-title" data-mascot-host><PageHeading title="Achievements"/>
        <Mascot variant={earned?'tabby-celebrating':'tabby-sitting'} size="small" motion="hop" reaction="hover"/>
        <TutorialHint id="collection"/></div>
      <div className="plot-toggle" id="collection-filters">
        {['All','Earned','To discover'].map(name=><button key={name} aria-pressed={filter===name}
          onClick={()=>{setFilter(name);tutorialAction('filter-collection')}}>{name}</button>)}
      </div>
    </header>
    {error?<ErrorState description={error} onRetry={refresh}/>:!data?<LoadingState/>:<>
      <div className="collection-count"><span><AnimatedCount value={earned}/> of {items.length} collected</span>
        <progress value={earned} max={items.length||1} aria-label="Collection progress"/></div>
      <div id="award-shelves" key={filter}>
        {groups.map((name,i)=>{
          const shelf=visible.filter(a=>designs[a.code][0]===i)
          return shelf.length>0 && <section key={name}><h2>{name}</h2>
            <div className="award-shelf">{shelf.map(a=>
              <button key={a.code} data-code={a.code} onClick={()=>{setChosen(a);tutorialAction('open-award')}}>
                <Collectible award={a}/>
                <strong>{designs[a.code][1]}</strong>
                <small>{status(a)}</small>
                {!a.earned && a.amount>0 && <progress aria-label={designs[a.code][1]} value={a.amount} max={a.goal}/>}
              </button>)}</div>
          </section>
        })}
        {!visible.length && <p>{earned?'Your collection is complete.':'Your first collectible will appear here when you earn it.'}</p>}
      </div>
    </>}
    <Dialog title={chosen?designs[chosen.code][1]:'Achievement'} open={!!chosen} onClose={()=>setChosen(undefined)}>
      {chosen && <div className="award-detail" data-celebrate={!!chosen.earned}>
        <Collectible award={chosen}/>
        <strong>{chosen.earned?'Earned · '+new Date(chosen.earned).toLocaleDateString(undefined,{timeZone:'UTC'}):status(chosen)}</strong>
        <p>{designs[chosen.code][2].replace('{n}',String(chosen.goal))}</p>
        {!chosen.earned && <progress aria-label="Milestone progress" value={chosen.amount} max={chosen.goal}/>}
      </div>}
    </Dialog>
  </div>
}
