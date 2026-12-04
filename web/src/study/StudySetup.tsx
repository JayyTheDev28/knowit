import { TutorialHint } from '../tutorials/TutorialSurface'
import { tutorialAction } from '../tutorials/guides'
import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { documentById, message, useResource } from '../library/data'
import { formats, type Material } from '../library/material'
import { Button } from '../components/ui/Button'
import { Checkbox, Input, Select } from '../components/ui/Fields'
import { ErrorState, LoadingState } from '../components/ui/States'
import { exclusion, history, modes, sessionURL, shuffled, start, type Mode } from './session'

export function SessionHistory({completedOnly=false}:{completedOnly?:boolean}){
  const read=useCallback((owner:string)=>history(owner,completedOnly),[completedOnly])
  const {data,error,refresh}=useResource(read)
  const rows=data?.filter(s=>!completedOnly || s.completed_at)
  return <section className="study-history"><h2>{completedOnly?'Recent study results':'Recent sessions'}</h2>
    {error?<ErrorState description={error} onRetry={refresh}/>:!rows?<LoadingState/>:!rows.length?<p>{completedOnly?'Your completed sessions will appear here.':'Your first saved session will appear here.'}</p>:
    <ul className="journal-rows">{rows.slice(0,completedOnly?3:20).map(s=><li key={s.id}><Link to={sessionURL(s.id)}>{s.completed_at?'Results':'Resume'} · {String(s.title)}</Link><small>{modes[s.mode as Mode]} · {new Date(s.started_at).toLocaleDateString()}</small></li>)}</ul>}</section>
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
    <fieldset disabled={busy}><legend>Session options <TutorialHint id={'mode-'+mode}/></legend>
    <div className="practice-columns"><Select id="study-mode" label="Study mode" value={mode} onChange={e=>setMode(e.target.value as Mode)}>
      {Object.entries(modes).filter(([k])=>k!=='mistake_review').map(([key,label])=><option key={key} value={key} disabled={!pool.some(q=>!exclusion(q,key as Mode))}>{label}{!pool.some(q=>!exclusion(q,key as Mode))?' — no compatible questions':''}</option>)}
      <option disabled>Mistake review — available from session results</option><option disabled>Adaptive learning — planned for Phase 7</option></Select>
    <Select label="Order" value={order} onChange={e=>setOrder(e.target.value)}><option value="sequential">Reviewer order</option><option value="random">Shuffle</option></Select>
    <Input label="Maximum questions" type="number" min={1} step={1} required value={limit} onChange={e=>setLimit(e.target.value)}/>
    <Select label="Question format" value={format} onChange={e=>setFormat(e.target.value)}><option value="">All formats</option>{Object.entries(formats).map(([k,v])=><option key={k} value={k}>{v}</option>)}</Select>
    {mode==='exam_simulation' && <Input label="Passing score (%)" type="number" min={1} max={100} required value={threshold} onChange={e=>setThreshold(e.target.value)}/>}</div>
    <fieldset className="practice-sections"><legend>Include sections</legend>{groups.map(s=><Checkbox key={s.id} label={s.title} checked={sections.includes(s.id)} onChange={e=>setSections(e.target.checked?[...sections,s.id]:sections.filter(id=>id!==s.id))}/>)}</fieldset>
    <Checkbox label="Bookmarked questions only" checked={bookmarks} onChange={e=>setBookmarks(e.target.checked)}/></fieldset>
    <div aria-live="polite"><strong>{Math.max(0,count)} of {eligible.length} compatible questions selected</strong>
    {reasons.size>0 && <p>Excluded from this mode: {[...reasons].map(([k,v])=>k+' ('+v+')').join(', ')}.</p>}
    {!eligible.length && <p>Choose another section, filter or study mode.</p>}
    {mode==='exam_simulation' && <p>Answers and explanations appear when you finish.</p>}</div>
    {error && <p role="alert">{error}</p>}<Button id="study-start" type="submit" disabled={!(count>0)} loading={busy}>Start session</Button>
  </form>
}
