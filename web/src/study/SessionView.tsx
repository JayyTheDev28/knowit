import { TutorialHint } from '../tutorials/TutorialSurface'
import { tutorialAction } from '../tutorials/guides'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useBlocker, useNavigate } from 'react-router'
import type { Json } from '../lib/database.types'
import { db, message, useResource } from '../library/data'
import { Button, LinkButton } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { AnimatedCount } from '../components/AnimatedCount'
import { Mascot } from '../components/Mascot'
import { StudyQuestion } from './StudyQuestion'
import { answerText,duration,modes,record,sessionURL,start,type Mode,type ResponseKind,type Session } from './session'

export function SessionView({initial}:{initial:Session}){
  const [session,setSession]=useState(initial)
  const {cards,responses,title}=session.summary
  const [index,setIndex]=useState(()=>Math.max(0,cards.findIndex(q=>!responses[q.id])))
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[showResult,setShowResult]=useState(!!initial.completed_at)
  const [drafts,setDrafts]=useState<Record<string,Json>>({})
  const [direction,setDirection]=useState('forward')
  const locked=useRef(false)
  const [pending,setPending]=useState<{id:string;value:Json;kind:ResponseKind}|null>(null)
  const q=cards[index],attempt=responses[q.id],count=Object.keys(responses).length
  const [clock,setClock]=useState(false),[now,setNow]=useState(()=>new Date().toISOString())
  useEffect(()=>{
    if(!clock || session.completed_at)return
    const timer=setInterval(()=>setNow(new Date().toISOString()),1000)
    return ()=>clearInterval(timer)
  },[clock,session.completed_at])
  const blocker=useBlocker(!session.completed_at)
  useEffect(()=>{
    if(session.completed_at)return
    const warn=(e:BeforeUnloadEvent)=>{if(locked.current || Object.keys(drafts).some(id=>!responses[id])){e.preventDefault();e.returnValue=''}}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[session.completed_at,drafts,responses])
  function move(i:number){if(busy || pending || i<0 || i>=cards.length)return;setDirection(i<index?'back':'forward');setIndex(i)}
  async function save(value:Json,kind:ResponseKind){
    if(locked.current || attempt)return
    const operation=pending ?? {id:q.id,value,kind}
    setPending(operation);locked.current=true;setBusy(true);setError('')
    try{setSession(await record(session.id,operation.id,operation.value,operation.kind));setPending(null);if(operation.kind!=='skip')tutorialAction('response-'+session.mode)}
    catch(e){setError(message(e));if(e && typeof e==='object' && 'code' in e && e.code==='P0001')setPending(null)}
    finally{locked.current=false;setBusy(false)}
  }
  if(showResult && session.completed_at)return <Results session={session}/>
  return <div className="practice-focus" onKeyDown={e=>{
    if(!e.altKey || ['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement).tagName))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(index+(e.key==='ArrowLeft'?-1:1))}
  }}>
    <header><p>{modes[session.mode]}</p><h1>{title}</h1></header>
    <div className="material-tools"><strong>Question {index+1} of {cards.length}</strong><span>{count} recorded</span></div>
    <div className="practice-progress" role="progressbar" aria-label="Recorded questions" aria-valuenow={count} aria-valuemin={0} aria-valuemax={cards.length}><span className="study-progress-fill" style={{'--progress-ratio':count/cards.length} as CSSProperties}/></div>
    <div className="practice-sheet" data-direction={direction} key={q.id}><StudyQuestion q={q} mode={session.summary.options.recallTyped && session.mode==='mistake_review' && q.format==='flashcard'?'active_recall':session.mode} draft={drafts[q.id]} remember={v=>setDrafts(old=>({...old,[q.id]:v}))} attempt={attempt} busy={busy || !!pending} save={save}/></div>
    {busy && <p role="status">Saving response…</p>}{error && <div role="alert"><p>{error}</p>{pending && <Button onClick={()=>{const op=pending!;void save(op.value,op.kind)}}>Retry save</Button>}</div>}
    <div className="material-actions"><Bookmark key={q.id} id={q.id}/>
      <Button variant="ghost" aria-pressed={clock} onClick={()=>{setNow(new Date().toISOString());setClock(!clock)}}>{clock?'Hide timer':'Show timer'}</Button>{clock && <span>{duration(session.started_at,session.completed_at ?? now)} elapsed</span>}</div>
    <nav id="study-navigation"  className="material-tools" aria-label="Study questions"><Button variant="secondary" disabled={!index || busy || !!pending} onClick={()=>move(index-1)}>Previous</Button>
      {session.completed_at?<Button onClick={()=>setShowResult(true)}>View results</Button>:<Button variant="secondary" disabled={busy || !!pending || (index===cards.length-1 && !attempt)} onClick={()=>move(index===cards.length-1?cards.findIndex(c=>!responses[c.id]):index+1)}>{index===cards.length-1?'Next unanswered':'Next question'}</Button>}</nav>
    <Dialog open={blocker.state==='blocked'} title="Leave this session?" description="Recorded responses are saved. You can resume from Study. Any unsubmitted answer will be lost." onClose={()=>blocker.reset?.()}><div className="material-actions"><Button onClick={()=>blocker.reset?.()}>Keep studying</Button><Button variant="secondary" disabled={busy} onClick={()=>blocker.proceed?.()}>Leave session</Button></div></Dialog>
  </div>
}
function Bookmark({id}:{id:string}){
  const read=useCallback(async()=>{
    const {data,error}=await db().from('questions').select('is_bookmarked').eq('id',id).maybeSingle()
    if(error)throw error
    return data
  },[id])
  const {data,error,refresh}=useResource(read)
  const [busy,setBusy]=useState(false),[failure,setFailure]=useState('')
  async function toggle(){
    if(!data || busy)return
    setBusy(true);setFailure('')
    try {
      const result=await db().from('questions').update({is_bookmarked:!data.is_bookmarked}).eq('id',id).select('id').single()
      if(result.error)throw result.error
      refresh()
    }catch(e){setFailure(message(e))}finally{setBusy(false)}
  }
  return <><Button variant="ghost" aria-pressed={data?.is_bookmarked ?? false} disabled={!data || busy} onClick={toggle}>
    {data?.is_bookmarked?'Remove bookmark':'Bookmark question'}</Button>
    {(error || failure) && <span role="alert">{error || failure} <Button variant="ghost" onClick={refresh}>Refresh bookmark</Button></span>}</>
}
function Results({session}:{session:Session}){
  const navigate=useNavigate(),{cards,responses,title,reviewer,options}=session.summary
  const [error,setError]=useState(''),[busy,setBusy]=useState(false)
  const request=useRef<{key:string;kind:string}|null>(null),lock=useRef(false)
  const entries=Object.values(responses), mistakes=cards.filter(q=>responses[q.id]?.correct===false)
  const graded=entries.filter(r=>r.kind==='answer'), correct=graded.filter(r=>r.correct).length, ratings=entries.filter(r=>r.kind==='rate')
  const accuracy=graded.length?Math.round(100*correct/graded.length):null
  async function repeat(incorrect:boolean){
    if(lock.current)return
    lock.current=true;setBusy(true);setError('')
    const kind:Mode=incorrect?'mistake_review':session.mode
    const action=incorrect?'retry':'restart'
    if(request.current?.kind!==action)request.current={kind:action,key:crypto.randomUUID()}
    try{navigate(sessionURL(await start(reviewer,kind,(incorrect?mistakes:cards).map(c=>c.id),{...options,recallTyped:session.mode==='active_recall'||options.recallTyped===true},request.current.key)));tutorialAction('start-'+kind)}
    catch(e){setError(message(e))}finally{lock.current=false;setBusy(false)}
  }
  return <section id="study-results" className="practice-results study-session-complete">
    <header><div><p>{title}</p><h1>Session complete</h1><TutorialHint id="results"/><p>{modes[session.mode]} · {duration(session.started_at,session.completed_at!)} elapsed</p></div><Mascot variant="tabby-celebrating" size="small"/></header>
    <dl>{Object.entries({'Attempted':graded.length+ratings.length,'Correct':correct,'Incorrect':mistakes.length,'Skipped':entries.filter(r=>r.kind==='skip').length,'Self-assessed':ratings.length}).map(([label,n])=><div key={label}><dt>{label}</dt><dd><AnimatedCount value={n}/></dd></div>)}</dl>
    <p>{accuracy===null?'No automatically graded answers.':accuracy+'% accuracy across '+graded.length+' graded answers.'}</p>
    {session.mode==='exam_simulation' && <p>Exam score {Math.round(correct/cards.length*100)}% including skips · Passing score {options.threshold}% · {100*correct/cards.length>=options.threshold?'Passed':'Below passing score'}</p>}
    {ratings.length>0 && <p>Recall ratings · {['again','hard','good','easy'].map(r=>r+' '+ratings.filter(a=>a.rating===r).length).join(' · ')}</p>}
    <div className="material-actions">{mistakes.length>0 && <><TutorialHint id="mode-mistake_review"/><Button id="retry-mistakes" disabled={busy} onClick={()=>repeat(true)}>Retry incorrect answers</Button></>}<Button variant="secondary" disabled={busy} onClick={()=>repeat(false)}>Restart session</Button></div>
    {error && <p role="alert">{error}</p>}
    <h2>Mistake review</h2>{mistakes.length===0?<p>No incorrect graded answers in this session.</p>:mistakes.map(q=><article key={q.id}><h3>{q.prompt}</h3><p>Your answer · {answerText(responses[q.id].value)}</p><p>Expected · {answerText(q.answer)}</p>{q.explanation && <p>{q.explanation}</p>}</article>)}
    {session.mode==='exam_simulation' && <details><summary>Review every question</summary>{cards.map(q=><p key={q.id}><strong>{q.prompt}</strong> · {answerText(q.answer)} {q.explanation}</p>)}</details>}
    <div className="material-actions"><LinkButton variant="secondary" to={'/app/reviewers/'+reviewer}>Open reviewer</LinkButton><LinkButton variant="ghost" to="/app">Dashboard</LinkButton></div>
  </section>
}
