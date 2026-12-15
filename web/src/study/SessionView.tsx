import { ReviewFeedback } from './Mastery'
import { stages } from './learning'
import { ModeArt } from './ModeArt'
import { TutorialHint } from '../tutorials/TutorialSurface'
import { tutorialAction } from '../tutorials/guides'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useBlocker, useNavigate } from 'react-router'
import type { Json } from '../lib/database.types'
import { db, message, useResource } from '../library/data'
import { Button, LinkButton } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Icon, type IconName } from '../components/Icon'
import { QuestionJump } from '../components/QuestionJump'
import { AccuracyRing } from './AccuracyRing'
import { AnimatedCount } from '../components/AnimatedCount'
import { Mascot } from '../components/Mascot'
import { StudyQuestion } from './StudyQuestion'
import { answerText,duration,modes,record,sessionURL,start,type Mode,type ResponseKind,type Session } from './session'

export function SessionView({initial}:{initial:Session}){
  const [session,setSession]=useState(initial)
  const {cards,responses,title}=session.summary
  const [index,setIndex]=useState(()=>Math.max(0,cards.findIndex(q=>!responses[q.id])))
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[showResult,setShowResult]=useState(!!initial.completed_at)
  const hints=useRef(new Set<string>())
  const [drafts,setDrafts]=useState<Record<string,Json>>({})
  const [direction,setDirection]=useState('forward')
  const locked=useRef(false)
  const [pending,setPending]=useState<{id:string;value:Json;kind:ResponseKind;hinted:boolean}|null>(null)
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
  const position=useRef<HTMLDivElement>(null)
  const nextOpen=cards.findIndex(c=>!responses[c.id])
  function move(i:number){
    if(busy || pending || i<0 || i>=cards.length || i===index)return
    setDirection(i<index?'back':'forward')
    setIndex(i)
    if(position.current && position.current.getBoundingClientRect().top<0){
      position.current.focus({preventScroll:true})
      position.current.scrollIntoView({block:'start'})
    }
  }
  async function save(value:Json,kind:ResponseKind){
    if(locked.current || attempt)return
    const operation=pending ?? {id:q.id,value,kind,hinted:hints.current.has(q.id)}
    setPending(operation);locked.current=true;setBusy(true);setError('')
    try{
      setSession(await record(session.id,operation.id,operation.value,operation.kind,operation.hinted))
      setPending(null)
      if(operation.kind!=='skip')tutorialAction('response-'+session.mode)
      if(operation.kind==='rate')tutorialAction('rate-card')
    }
    catch(e){setError(message(e));if(e && typeof e==='object' && 'code' in e && e.code==='P0001')setPending(null)}
    finally{locked.current=false;setBusy(false)}
  }
  if(showResult && session.completed_at)return <Results session={session}/>
  return <div className="practice-focus" data-mode={session.mode} onKeyDown={e=>{
    if(!e.altKey || ['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement).tagName))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(index+(e.key==='ArrowLeft'?-1:1))}
  }}>
    <header className="session-caption"><ModeArt mode={session.mode}/><p>{modes[session.mode]}</p><h1>{title}</h1></header>
    <div className="material-tools session-position" tabIndex={-1} ref={position}>
      {session.mode==='exam_simulation'?<strong>Question {index+1} of {cards.length}</strong>:
        <QuestionJump prefix="Question " index={index} onJump={move} disabled={busy||!!pending}
          labels={cards.map(item=>responses[item.id]?'Recorded':'Unanswered')}/>}
      <span className="record-count">{count>0 && <Icon name="check" size={16}/>}{count} recorded{count>0 && !session.completed_at?' · Saved':''}</span>
    </div>
    <div className="practice-progress" role="progressbar" aria-label="Recorded questions" aria-valuenow={count} aria-valuemin={0} aria-valuemax={cards.length}><span className="study-progress-fill" style={{'--progress-ratio':count/cards.length} as CSSProperties}/></div>
    {session.mode==='exam_simulation' && <nav className="exam-pages" aria-label="Exam questions">
      {cards.map((item,i)=><button key={item.id} disabled={busy||!!pending} aria-current={i===index?'step':undefined}
        data-recorded={!!responses[item.id]} onClick={()=>move(i)}
        aria-label={'Question '+(i+1)+(responses[item.id]?' recorded':' unanswered')}>{i+1}</button>)}
    </nav>}
    <div className="practice-sheet" data-direction={direction} key={q.id}><StudyQuestion onHint={()=>hints.current.add(q.id)} q={q} mode={session.summary.options.recallTyped && session.mode==='mistake_review' && q.format==='flashcard'?'active_recall':session.mode} draft={drafts[q.id]} remember={v=>setDrafts(old=>({...old,[q.id]:v}))} attempt={attempt} busy={busy || !!pending} save={save}/></div>
    {attempt?.review && session.mode!=='exam_simulation' && <ReviewFeedback review={attempt.review}/>}
    {busy && <p role="status">Saving response…</p>}{error && <div role="alert"><p>{error}</p>{pending && <Button onClick={()=>{const op=pending!;void save(op.value,op.kind)}}>Retry save</Button>}</div>}
    <div className="material-actions"><Bookmark key={q.id} id={q.id}/>
      <Button variant="ghost" aria-pressed={clock} onClick={()=>{setNow(new Date().toISOString());setClock(!clock)}}>{clock?'Hide timer':'Show timer'}</Button>{clock && <span>{duration(session.started_at,session.completed_at ?? now)} elapsed</span>}</div>
    <nav id="study-navigation"  className="material-tools" aria-label="Study questions"><Button variant="secondary" disabled={!index || busy || !!pending} onClick={()=>move(index-1)}>Previous</Button>
      {index<cards.length-1?<Button variant="secondary" disabled={busy || !!pending} onClick={()=>move(index+1)}>Next question</Button>:
        !session.completed_at && <Button variant="secondary" disabled={busy || !!pending || nextOpen<0 || nextOpen===index} onClick={()=>move(nextOpen)}>Next unanswered</Button>}
      {session.completed_at && <Button onClick={()=>setShowResult(true)}>View results</Button>}</nav>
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
  const scheduled=entries.flatMap(r=>r.review??[])
  const advanced=scheduled.filter(r=>stages.findIndex(s=>s===r.after)>stages.findIndex(s=>s===r.before)).length
  const skipped=entries.filter(r=>r.kind==='skip').length
  const celebrate=correct>0 && correct/cards.length>=.8 && (session.mode!=='exam_simulation'||100*correct/cards.length>=options.threshold)
  const counts:[string,number,IconName][]=[
    ['Attempted',graded.length+ratings.length,'pencil'],['Correct',correct,'check'],
    ['Incorrect',mistakes.length,'cross'],['Skipped',skipped,'skip'],['Self-assessed',ratings.length,'layers']
  ]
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
    <header className="result-print" data-celebrate={celebrate} data-mascot-host>
      {celebrate && <div className="study-confetti" aria-hidden="true">{Array.from({length:12},(_,i)=>
        <span key={i} style={{'--particle':i%4,'--particle-x':(i%2?1:-1)*(24+i*9)+'px','--particle-y':-(i%4+1)*18+'px','--confetti-color':['#9678e6','#d99951','#54b9a4'][i%3]} as CSSProperties}/>)}</div>}
      {accuracy===null?<ModeArt mode={session.mode}/>:<AccuracyRing value={accuracy}/>}
      <div>
        <p>{title} · {modes[session.mode]} · {duration(session.started_at,session.completed_at!)}</p>
        <h1>Session complete</h1>
        <strong>{accuracy===null?'No automatically graded answers.':accuracy+'% accuracy across '+graded.length+' graded '+(graded.length===1?'answer.':'answers.')}</strong>
        <TutorialHint id="results"/>
      </div>
      <Mascot variant={celebrate?'tabby-celebrating':mistakes.length?'tuxedo-thinking':'tabby-reading'} motion={celebrate?'bounce':'peek'} reaction="hover" mobileSize="small"/>
    </header>
    <div className="session-strip" aria-label="Responses in question order" role="img">
      {cards.map((item,i)=>{
        const r=responses[item.id]
        const mark=r?.kind==='answer'?(r.correct?'Correct':'Incorrect'):r?.kind==='rate'?'Self-assessed':'Skipped'
        return <span key={item.id} data-mark={mark} title={'Question '+(i+1)+' · '+mark}/>
      })}
    </div>
    <dl>{counts.map(([label,n,icon])=><div key={label} data-result={icon}><dt><Icon name={icon}/>{label}</dt><dd><AnimatedCount value={n}/></dd></div>)}</dl>
    {!!scheduled.length && <div className="review-outcome">
      <span>{advanced?advanced+' '+(advanced===1?'question moved':'questions moved')+' up a stage.':'Practice recorded. Keep building at your own pace.'}</span>
      <LinkButton to={'/app/review?reviewer='+reviewer} variant="secondary">Daily review</LinkButton>
      <details><summary>Review schedule after this session</summary>
        {cards.map((q,i)=>{
          const review=responses[q.id]?.review
          return review && <div key={q.id}><strong>Question {i+1}</strong><ReviewFeedback review={review}/></div>
        })}
      </details>
    </div>}
    {session.mode==='exam_simulation' && <p>Exam score {Math.round(correct/cards.length*100)}% including skips · Passing score {options.threshold}% · {100*correct/cards.length>=options.threshold?'Passed':'Below passing score'}</p>}
    {ratings.length>0 && <p>Recall ratings · {['again','hard','good','easy'].map(r=>r+' '+ratings.filter(a=>a.rating===r).length).join(' · ')}</p>}
    <div className="material-actions">{mistakes.length>0 && <><TutorialHint id="mode-mistake_review"/><Button id="retry-mistakes" disabled={busy} onClick={()=>repeat(true)}><Icon name="flip"/>Retry incorrect answers</Button></>}<Button variant="secondary" disabled={busy} onClick={()=>repeat(false)}><Icon name="play"/>Study again</Button><LinkButton variant="ghost" to={'/app/reviewers/'+reviewer}>Return to reviewer</LinkButton></div>
    {error && <p role="alert">{error}</p>}
    <h2 className="mistake-heading"><ModeArt mode="mistake_review"/>Mistake review</h2>{mistakes.length===0?<p>No incorrect graded answers in this session.</p>:mistakes.map((q,i)=><details className="answer-comparison" key={q.id} open={i===0}>
      <summary>{q.prompt}</summary>
      <div>
        <p><strong><Icon name="cross"/>Your answer</strong>{answerText(responses[q.id].value)}</p>
        <p><strong><Icon name="check"/>Expected</strong>{answerText(q.answer)}</p>
      </div>
      {q.explanation && <p>{q.explanation}</p>}
    </details>)}
    {session.mode==='exam_simulation' && <details><summary>Review every question</summary>{cards.map(q=><p key={q.id}><strong>{q.prompt}</strong> · {answerText(q.answer)} {q.explanation}</p>)}</details>}
    <div className="material-actions"><LinkButton variant="ghost" to="/app">Dashboard</LinkButton></div>
  </section>
}
