import { AccuracyRing } from './AccuracyRing'
import { ModeArt } from './ModeArt'
import { TutorialHint } from '../tutorials/TutorialSurface'
import { tutorialAction } from '../tutorials/guides'
import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { documentById, message, useResource } from '../library/data'
import { formats, type Material } from '../library/material'
import { Button } from '../components/ui/Button'
import { Checkbox, Input, Select } from '../components/ui/Fields'
import { ErrorState, LoadingState } from '../components/ui/States'
import { duration, exclusion, history, modes, sessionURL, shuffled, start, type Mode } from './session'

export function SessionHistory({completedOnly=false,unfinished=false,smartOnly=false}:{completedOnly?:boolean;unfinished?:boolean;smartOnly?:boolean}){
  const read=useCallback((owner:string)=>history(owner,completedOnly,unfinished,smartOnly),[completedOnly,unfinished,smartOnly])
  const {data,error,refresh}=useResource(read)
  const rows=data?.filter(s=>unfinished?!s.completed_at:!completedOnly || s.completed_at)
  if(unfinished && !error && !rows?.length)return null
  return <section className="study-history" data-resume={unfinished}><h2>{unfinished?'Continue studying':completedOnly?'Recent study results':'Recent sessions'}</h2>
    {error?<ErrorState description={error} onRetry={refresh}/>:!rows?<LoadingState/>:!rows.length?<p>{completedOnly?'Your completed sessions will appear here.':'Your first saved session will appear here.'}</p>:
    <ul className="journal-rows">{rows.slice(0,smartOnly?1:completedOnly?3:unfinished?2:20).map(s=><li key={s.id}>
      <Link to={sessionURL(s.id)}>
        <ModeArt mode={s.mode as Mode}/>
        <span><span className="sr-only">{s.completed_at?'Results for ':''}</span>{!s.completed_at && 'Resume · '}{String(s.title)}
          <small>{s.mode==='quick_review'?'Mixed practice':modes[s.mode as Mode]}</small>
          <small>{s.completed_at && duration(s.started_at,s.completed_at)+' · '}{new Date(s.started_at).toLocaleDateString()}</small>
        </span>
        {completedOnly && s.accuracy!==null && <span className="history-score"><AccuracyRing value={s.accuracy}/></span>}
      </Link></li>)}</ul>}</section>
}
export function StudySetup({id}:{id:string}){
  const read=useCallback(()=>documentById(id),[id])
  const {data,error,refresh}=useResource(read)
  return error?<ErrorState description={error} onRetry={refresh}/>:!data?<LoadingState/>:<Selection doc={data}/>
}
function Selection({doc}:{doc:Material}){
  const navigate=useNavigate()
  const [mode,setMode]=useState<Mode>('quick_review'),[order,setOrder]=useState('sequential'),[format,setFormat]=useState('')
  const groups=[{id:'',title:'Unsectioned'},...doc.sections]
  const [sections,setSections]=useState(groups.map(s=>s.id)),[bookmarks,setBookmarks]=useState(false)
  const [limit,setLimit]=useState('10'),[threshold,setThreshold]=useState('70'),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const lock=useRef(false), request=useRef<{signature:string;key:string;queue:string[]}|null>(null)
  const pool=doc.questions.filter(q=>sections.includes(q.section_id ?? '') && (!bookmarks || q.is_bookmarked) && (!format || q.format===format))
  const eligible=pool.filter(q=>!exclusion(q,mode))
  const reasons=new Map<string,number>()
  for(const q of pool){const reason=exclusion(q,mode);if(reason)reasons.set(reason,(reasons.get(reason) ?? 0)+1)}
  const count=Math.min(Number(limit),eligible.length)
  async function begin(){
    if(lock.current || !count)return
    lock.current=true;setBusy(true);setError('')
    const options={sections,order,format,bookmarks,threshold:Number(threshold)}
    const signature=JSON.stringify([mode,options,count,eligible.map(q=>q.id)])
    if(request.current?.signature!==signature)request.current={signature,key:crypto.randomUUID(),queue:(order==='random'?shuffled(eligible):eligible).slice(0,count).map(q=>q.id)}
    try{const id=await start(doc.id!,mode,request.current.queue,options,request.current.key);tutorialAction('start-'+mode);navigate(sessionURL(id))}
    catch(e){setError(message(e))}finally{lock.current=false;setBusy(false)}
  }
  return <form className="practice-setup" onSubmit={e=>{e.preventDefault();void begin()}}>
    <fieldset className="session-decisions" disabled={busy}><legend className="sr-only">Session options</legend>
    <fieldset id="study-mode"><legend><span>2</span> Study mode <TutorialHint id={'mode-'+mode}/></legend><div className="mode-tray">
      {Object.entries(modes).filter(([key])=>key!=='mistake_review' && key!=='smart_learn').map(([key,label])=>{
        const available=pool.filter(q=>!exclusion(q,key as Mode)).length
        const disabled=!available
        return <label key={key} className="mode-option"><input type="radio" name="practice-mode" value={key} checked={mode===key} disabled={disabled} onChange={()=>setMode(key as Mode)}/><ModeArt mode={key as Mode}/><span>{key==='quick_review'?'Mixed practice':label}<small>{disabled?'No compatible questions':available+' compatible'}</small></span></label>
      })}</div></fieldset>
    <section className="session-options"><h2><span>3</span> Choose questions</h2>
      <div className="practice-columns">
        <Input label="Maximum questions" type="number" min={1} step={1} required value={limit} onChange={e=>setLimit(e.target.value)}/>
        <Select label="Order" value={order} onChange={e=>setOrder(e.target.value)}><option value="sequential">Reviewer order</option><option value="random">Shuffle</option></Select>
      </div>
      {mode==='exam_simulation' && <Input label="Passing score (%)" type="number" min={1} max={100} required value={threshold} onChange={e=>setThreshold(e.target.value)}/>}
      <fieldset className="practice-sections"><legend>Include sections</legend>{groups.map(s=><Checkbox key={s.id} label={s.title} checked={sections.includes(s.id)} onChange={e=>setSections(e.target.checked?[...sections,s.id]:sections.filter(id=>id!==s.id))}/>)}</fieldset>
      <details className="session-filters"><summary>Filters{(format||bookmarks)?' · '+[bookmarks?'Bookmarks':'',formats[format as keyof typeof formats]].filter(Boolean).join(', '):''}</summary>
        <Checkbox label="Bookmarked questions only" checked={bookmarks} onChange={e=>setBookmarks(e.target.checked)}/>
        <Select label="Question format" value={format} onChange={e=>setFormat(e.target.value)}><option value="">All formats</option>{Object.entries(formats).map(([k,v])=><option key={k} value={k}>{v}</option>)}</Select>
      </details>
    <div className="session-count" aria-live="polite"><strong>{Number.isInteger(count)?Math.max(0,count):0} of {eligible.length} compatible questions selected</strong>
    {reasons.size>0 && <p>Excluded from this mode: {[...reasons].map(([k,v])=>k+' ('+v+')').join(', ')}.</p>}
    {!eligible.length && <p>Choose another section, filter or study mode.</p>}
    {mode==='exam_simulation' && <p>Answers and explanations appear when you finish.</p>}</div>
    {error && <p role="alert">{error}</p>}<Button id="study-start" type="submit" disabled={!(count>0)} loading={busy}>Start studying</Button>
    </section></fieldset>
  </form>
}
