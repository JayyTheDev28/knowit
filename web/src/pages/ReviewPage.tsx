import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { Button, LinkButton } from '../components/ui/Button'
import { Input, Select } from '../components/ui/Fields'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States'
import { AnimatedCount } from '../components/AnimatedCount'
import { Mascot } from '../components/Mascot'
import { Cover } from '../library/StudyMaterials'
import { message, quantity, summaries, useResource, type Summary } from '../library/data'
import { tutorialAction } from '../tutorials/guides'
import { TutorialHint } from '../tutorials/TutorialSurface'
import { SessionHistory } from '../study/StudySetup'
import { sessionURL, start } from '../study/session'
import { dueCount, focuses, selectCards, type Focus, type Schedule } from '../study/learning'
import { useSchedule } from '../study/useSchedule'
import { MasteryBar } from '../study/Mastery'

export default function ReviewPage(){
  const books=useResource(summaries)
  const queue=useSchedule()
  const error=books.error||queue.error
  return <div className="daily-review">
    <header className="material-tools">
      <div className="study-title" data-mascot-host>
        <PageHeading title="Daily review"/>
        <Mascot variant="tabby-reading" size="small" motion="peek" reaction="hover"/>
      </div>
      <LinkButton variant="secondary" to="/app/study">All study modes</LinkButton>
    </header>
    <SessionHistory unfinished smartOnly/>
    {error?<ErrorState description={error} onRetry={()=>{books.refresh();queue.refresh()}}/>:
      !queue.data || !books.data?<LoadingState/>:
      !queue.data.cards.length?<EmptyState title="Your review queue is empty" description="Add a question to an active reviewer to begin." action={<LinkButton to="/app/library">Open library</LinkButton>}/>:
      <Planner schedule={queue.data} books={books.data.filter(b=>!b.archived_at)}/>}
  </div>
}

function Planner({schedule,books}:{schedule:Schedule;books:Summary[]}){
  const navigate=useNavigate()
  const [params]=useSearchParams()
  const [chosen,setChosen]=useState(params.get('reviewer'))
  const [section,setSection]=useState('all')
  const [focus,setFocus]=useState<Focus>('recommended')
  const [length,setLength]=useState('10')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const request=useRef<{signature:string;key:string}|null>(null)
  const lock=useRef(false)
  const {cards,byBook,upcoming}=schedule
  const titles=new Map(books.map(b=>[b.id,b]))
  const available=selectCards(cards,focus)
  const order=new Set([...available.map(c=>c.reviewer_id),...byBook.keys()])
  const reviewers=[...order].flatMap(id=>titles.get(id)??[])
  const book=reviewers.find(b=>b.id===chosen)??reviewers[0]
  const scope=byBook.get(book?.id)??[]
  const sections=new Map(scope.map(c=>[c.section_id??'none',c.section_title??'Unsectioned']))
  const current=selectCards(scope,focus,section,Math.max(0,Math.min(100,Number(length))))
  const peak=Math.max(1,...upcoming.map(d=>d.count))
  const next=cards.filter(c=>c.bucket==='later').reduce((n,c)=>Math.min(n,c.due),Infinity)
  // A filter can recommend a book until the learner explicitly picks one.
  function choose(id:string){
    setChosen(id)
    setSection('all')
    setError('')
  }
  async function begin(){
    if(lock.current || !current.length || !book)return
    lock.current=true
    setBusy(true)
    setError('')
    const ids=current.map(c=>c.id)
    const signature=JSON.stringify([book.id,focus,section,ids])
    if(request.current?.signature!==signature)request.current={signature,key:crypto.randomUUID()}
    try{
      const id=await start(book.id,'smart_learn',ids,{
        order:focus,sections:section==='all'?[...sections.keys()]:[section],format:'',bookmarks:false,threshold:70,
      },request.current.key)
      tutorialAction('start-smart_learn')
      navigate(sessionURL(id))
    }catch(e){setError(message(e))}
    finally{lock.current=false;setBusy(false)}
  }
  if(!book)return <p>These reviewers are unavailable. Refresh to update your queue.</p>
  return <>
    <div className="review-heading"><h2>Smart Learn</h2><TutorialHint id="mode-smart_learn"/>
      <span>{dueCount(cards)?quantity(dueCount(cards),'question')+' due across your library':'All caught up for today'}</span>
    </div>
    <div id="queue-filters" role="group" aria-label="Review focus">
      {(Object.keys(focuses) as Focus[]).map(key=>
        <button key={key} disabled={busy} aria-pressed={focus===key} data-focus={key}
          onClick={()=>{
            setFocus(key)
            setError('')
            tutorialAction('choose-focus')
          }}>
          <strong><AnimatedCount value={selectCards(cards,key).length}/></strong>{focuses[key]}
        </button>)}
    </div>
    <div className="review-spread">
      <div className="review-books">
        <h2>Reviewers</h2>
        <div key={focus} role="group" aria-label="Choose a notebook">
          {reviewers.map(b=>{
            const rows=byBook.get(b.id)!
            const count=selectCards(rows,focus).length
            return <button key={b.id} disabled={busy} aria-pressed={book.id===b.id} onClick={()=>choose(b.id)}>
              <Cover subject={b.folder_id??b.id} title={b.title} folder={quantity(rows.length,'question')}/>
              <span><strong>{b.title}</strong>
                <small>{count===1?'1 match':count+' matches'} · {dueCount(rows)} due</small>
                <MasteryBar cards={rows}/>
              </span>
            </button>
          })}
        </div>
      </div>
      <form className="review-plan" onSubmit={event=>{event.preventDefault();void begin()}}>
        <fieldset disabled={busy}>
          <Select label="Reviewer" id="review-book" value={book.id} onChange={e=>choose(e.target.value)}>
            {reviewers.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}
          </Select>
          <div id="review-mastery" key={book.id}><MasteryBar cards={scope} legend/></div>
          <div className="review-options">
            <Select label="Section" id="review-section" value={section} onChange={e=>setSection(e.target.value)}>
              <option value="all">All sections</option>
              {[...sections].map(([id,name])=><option key={id} value={id}>{name}</option>)}
            </Select>
            <Input type="number" required id="review-length" min={1} max={100} step={1}
              label="Max questions" value={length} onChange={e=>setLength(e.target.value)}/>
          </div>
          <p role="status">{quantity(current.length,'question')} · {focus==='recommended'?'Due first, then new material':focus==='difficult'?'Includes early practice':focuses[focus]}</p>
          {!current.length && <p>Try another focus or section, or come back when more questions are due.</p>}
          <Button id="start-review" type="submit" disabled={!current.length} loading={busy}>Start review</Button>
          {error && <p role="alert">{error}</p>}
        </fieldset>
      </form>
    </div>
    <section className="review-week">
      <h2>Next seven days</h2>
      <p>{Number.isFinite(next)?'Next up · '+new Date(next).toLocaleDateString():'Future reviews appear here as you study.'}</p>
      <ol>{upcoming.map(({day,count})=><li key={+day} aria-label={day.toLocaleDateString()+' · '+quantity(count,'question')}>
        <strong>{count}</strong><span style={{height:(count/peak)*38+3}}/>
        <time>{day.toLocaleDateString(undefined,{weekday:'short'})}</time>
      </li>)}</ol>
    </section>
  </>
}
