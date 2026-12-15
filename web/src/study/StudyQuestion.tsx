import { tutorialAction } from '../tutorials/guides'
import { TutorialHint } from '../tutorials/TutorialSurface'
import { useRef, useState } from 'react'
import type { Json } from '../lib/database.types'
import { formats, pairs, strings, type Question } from '../library/material'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import { MatchBoard } from './MatchBoard'
import { Input, Textarea } from '../components/ui/Fields'
import { answerText, isCard, shuffled, type Attempt, type Mode, type ResponseKind } from './session'

type Props={onHint:()=>void;q:Question;mode:Mode;attempt?:Attempt;draft?:Json;remember:(v:Json)=>void;busy:boolean;save:(value:Json,kind:ResponseKind)=>void}
export function StudyQuestion({q,mode,attempt,draft,remember,busy,save,onHint}:Props){
  const card=isCard(q,mode)
  const [flipped,setFlipped]=useState<boolean | null>(null)
  const [choices]=useState(()=>shuffled(strings(q.properties.options)))
  const [definitions]=useState(()=>shuffled([...new Set(pairs(q.answer).map(p=>p.definition))]))
  const [steps]=useState(()=>{
    const original=strings(q.answer), mixed=shuffled(original)
    return mixed.length>1 && mixed.every((v,i)=>v===original[i])?[...mixed.slice(1),mixed[0]]:mixed
  })
  const [value,setLocal]=useState<Json>(()=>attempt?.value ?? draft ?? (q.format==='sequencing'?steps:
    q.format==='fill_in_the_blanks'?strings(q.answer).map(()=>''):q.format==='matching'?pairs(q.answer).map(p=>({term:p.term,definition:''})):
    q.format==='multiple_select'?[]:''))
  function setValue(next:Json){setLocal(next);remember(next)}
  const touch=useRef<{x:number;y:number}|null>(null)
  const reveal=flipped ?? !!attempt
  function flip(){
    setFlipped(!reveal)
    if(!reveal && !attempt)tutorialAction('reveal-card')
  }
  const exam=mode==='exam_simulation'
  const valid=typeof value==='boolean'||(typeof value==='string'?!!value.trim():Array.isArray(value) && value.length>0 && value.every(v=>
    typeof v==='string'?!!v.trim():v && typeof v==='object' && 'definition' in v && !!v.definition))
  const recorded=attempt?.kind==='skip'?'Skipped':attempt?.kind==='rate'?'Self-assessed · '+attempt.rating:exam?'Answer recorded':attempt?.correct?'Correct':'Incorrect'
  return <article className="study-question-enter practice-question" data-format={card?'flashcard':q.format}>
    <small>{card?'Flashcard':formats[q.format]}</small>
    {q.format==='image_identification' && String(q.properties.image_url).startsWith('https://') && <a className="text-link" href={String(q.properties.image_url)} target="_blank" rel="noreferrer">Open reference image</a>}
    {card?<><div className="study-card" data-flipped={reveal}
      onTouchStart={e=>{touch.current=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null}}
      onTouchCancel={()=>{touch.current=null}}
      onTouchEnd={e=>{
        const start=touch.current
        touch.current=null
        if(!start)return
        const end=e.changedTouches[0]
        const dx=Math.abs(end.clientX-start.x)
        if(dx>60 && dx>Math.abs(end.clientY-start.y))flip()
      }}>
      <div className="study-card-inner" aria-live="polite"><div className="study-card-face" aria-hidden={reveal}><h2>{q.prompt}</h2></div>
      <div id="study-answer" className="study-card-face" data-side="answer" aria-hidden={!reveal}><small>Answer</small><p>{answerText(q.answer)}</p></div></div></div>
      <Button id="study-reveal" variant={reveal?'secondary':'primary'} aria-controls="study-answer" aria-expanded={reveal}
        onClick={flip}><Icon name="flip"/>{reveal?'Show front':'Reveal answer'}</Button>
      {!attempt && !reveal && <TutorialHint id="recall-ratings"/>}
      {!attempt && reveal && <fieldset id="recall-rating" disabled={busy}><legend>How well did you recall it?</legend><div className="material-actions">{['again','hard','good','easy'].map(r=><Button key={r} variant="secondary" onClick={()=>save(r,'rate')}>{r[0].toUpperCase()+r.slice(1)}</Button>)}</div></fieldset>}</>:
      <><h2>{q.prompt}</h2>
      {!attempt && <form onSubmit={e=>{e.preventDefault();if(valid && !busy)save(value,'answer')}}><fieldset disabled={busy} className="practice-inputs"><legend className="sr-only">Your response</legend>
      {['multiple_choice','multiple_select','true_false'].includes(q.format)?<div className="practice-choices">{(q.format==='true_false'?['True','False']:choices).map((option,i)=>{
        const val=q.format==='true_false'?option==='True':option
        const selected=q.format==='multiple_select'?strings(value).includes(option):value===val
        return <Button key={option} variant="secondary" data-letter={String.fromCharCode(65+i)} aria-pressed={selected} onClick={()=>setValue(q.format==='multiple_select'?(selected?strings(value).filter(v=>v!==option):[...strings(value),option]):val)}>{option}</Button>
      })}</div>:q.format==='matching'?<MatchBoard rows={pairs(value)} definitions={definitions} change={setValue}/>:
      q.format==='sequencing'?<ol className="practice-sequence">{strings(value).map((v,i)=><li key={i}><span>{i+1}. {v}</span>{[-1,1].map(delta=><Button key={delta} variant="ghost" aria-label={(delta<0?'Move up ':'Move down ')+v} disabled={i+delta<0 || i+delta>=strings(value).length} onClick={()=>{const next=strings(value);[next[i],next[i+delta]]=[next[i+delta],next[i]];setValue(next)}}>{delta<0?'Up':'Down'}</Button>)}</li>)}</ol>:
      q.format==='fill_in_the_blanks'?strings(value).map((v,i)=><Input key={i} label={'Blank '+(i+1)} value={v} onChange={e=>setValue(strings(value).map((a,j)=>i===j?e.target.value:a))}/>):
      q.format==='enumeration'?<Textarea label="Your items" hint="Enter one item per line, in any order." value={Array.isArray(value)?strings(value).join('\n'):''} onChange={e=>setValue(e.target.value.split('\n'))}/>:
      <Input label="Your answer" value={String(value)} onChange={e=>setValue(e.target.value)}/>}
      <Button id="study-submit" type="submit" disabled={!valid}>{exam?'Record answer':'Check answer'}</Button></fieldset></form>}</>}
    {!exam && q.hint && <details id="study-hint" onToggle={e=>{if(e.currentTarget.open && !attempt)onHint()}}><summary>Show hint</summary><div className="hint-slip"><Mascot variant="tuxedo-thinking" size="tiny"/><p>{q.hint}</p></div></details>}
    {attempt && <div role="status" data-mark={exam?'exam':attempt.kind==='answer'?String(attempt.correct):attempt.kind} className={attempt.correct===true && !exam?'study-answer-correct':attempt.correct===false && !exam?'study-answer-incorrect':''}>{!exam && <Mascot variant={attempt.correct?'tuxedo-winking':attempt.correct===false?'tabby-reading':'tabby-sitting'} size="small" mobileSize="tiny"/>}<strong>{recorded}</strong>
      {attempt.kind==='answer' && <p>Your answer · {answerText(attempt.value)}</p>}
      {!exam && !card && <p>Expected · {answerText(q.answer)}</p>}
      {!exam && (!card || reveal) && q.explanation && <p>{q.explanation}</p>}</div>}
    {!attempt && <Button id="study-skip" disabled={busy} variant="ghost" onClick={()=>save(null,'skip')}>Skip question</Button>}
  </article>
}
