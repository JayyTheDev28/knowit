import { useContext, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { TutorialContext, useTutorials } from './context'
import { entryPath, onPath, type Guide, type Step, create, editor, library, study, session } from './guides'
import { mark } from './progress'
import { Mascot } from '../components/Mascot'
import { Button } from '../components/ui/Button'
import './tutorials.css'

export function TutorialHint({id}:{id:string}) {
  const ctx=useContext(TutorialContext)
  const guide=ctx?.available.find(g=>g.id===id)
  if(!ctx || !guide)return null
  return <button type="button" className="tutorial-hint" aria-label={'Guide to '+guide.title} title={'Guide to '+guide.title}
    onClick={()=>{const entry=ctx.state.entries[id];ctx.change(mark(guide,entry?.status==='in-progress'?entry.step:0,'in-progress',id))}}>?</button>
}
function contextual(path:string) {
  if(path==='/app')return 'welcome'
  if(path===library)return 'library'
  if(path===create)return 'reviewer'
  if(onPath(editor,path))return 'editor'
  if(path==='/app/progress')return 'insights'
  if(path==='/app/achievements')return 'collection'
  if(path==='/app/review')return 'mode-smart_learn'
  if(path===study)return 'mode-quick_review'
  if(path==='/app/settings')return 'settings'
  if(path.startsWith('/admin'))return 'admin'
  return ''
}
function Suggestion({guide}:{guide:Guide}) {
  const {state,change}=useTutorials()
  const [offered]=useState(()=>state.suggestions && !state.seen[guide.id] && !state.entries[guide.id])
  useEffect(()=>{
    if(offered)change(s=>({...s,seen:{...s.seen,[guide.id]:guide.version}}))
  },[offered,change,guide])
  if(!offered || !state.suggestions || state.entries[guide.id])return null
  return <aside className="tutorial-invite" aria-label="Optional tutorial"><span>{guide.id==='welcome'?'Welcome to Knowit. Want a quick look around?':guide.title+' · Optional walkthrough'}</span>
    <button onClick={()=>change(mark(guide,0,'in-progress',guide.id))}>Show me</button>
    <button onClick={()=>change(mark(guide,0,'skipped',''))}>Skip</button></aside>
}
function useTarget(step:Step,path:string,finished:boolean) {
  const [element,setElement]=useState<HTMLElement|null>(null)
  useEffect(()=>{
    if(finished || !onPath(step.path,path))return
    let current:HTMLElement|null=null
    let described:string|null=null
    function release(){
      current?.classList.remove('tutorial-target')
      if(described)current?.setAttribute('aria-describedby',described)
      else current?.removeAttribute('aria-describedby')
    }
    function find(){
      const target=document.querySelector<HTMLElement>(step.target)
      if(target===current)return
      release()
      current=target
      target?.classList.add('tutorial-target')
      if(target){
        described=target.getAttribute('aria-describedby')
        target.setAttribute('aria-describedby',[described,'tutorial-instruction'].filter(Boolean).join(' '))
        target.scrollIntoView({block:'nearest',behavior:'instant'})
      }
      setElement(target)
    }
    find()
    const observer=new MutationObserver(find)
    observer.observe(document.querySelector('main')??document.body,{subtree:true,childList:true})
    return ()=>{observer.disconnect();release()}
  },[step,path,finished])
  return !finished && onPath(step.path,path) && element?.isConnected && element.matches(step.target)?element:null
}
function usePlacement(target:HTMLElement|null) {
  const slot=useRef<HTMLDivElement>(null)
  const [offset,setOffset]=useState(0)
  useEffect(()=>{
    function place(){
      if(!slot.current)return
      const base=slot.current.getBoundingClientRect()
      const top=target?.getBoundingClientRect().top ?? base.top
      setOffset(Math.max(0,top-base.top))
    }
    const observer=new ResizeObserver(place)
    if(target)observer.observe(target)
    if(slot.current?.parentElement)observer.observe(slot.current.parentElement)
    place()
    return ()=>observer.disconnect()
  },[target])
  return {slot,offset}

}
function Walkthrough({guide,index}:{guide:Guide;index:number}) {
  const {change,state,available}=useTutorials()
  const {pathname}=useLocation()
  const step=guide.steps[index], here=onPath(step.path,pathname)
  const finished=state.entries[guide.id]?.status==='completed'
  const target=useTarget(step,pathname,finished)
  const {slot,offset}=usePlacement(target)
  const heading=useRef<HTMLHeadingElement>(null)
  const [celebrating,setCelebrating]=useState(false)
  const last=index===guide.steps.length-1
  function advance() {
    if(last){change(mark(guide,index,'completed',guide.id));setCelebrating(true)}
    else change(mark(guide,index+1,'in-progress',guide.id))
  }
  useEffect(()=>{
    if(!here || !step.action)return
    function acted(event:Event) {
      if((event as CustomEvent<string>).detail!==step.action)return
      if(last)setCelebrating(true)
      change(mark(guide,last?index:index+1,last?'completed':'in-progress',guide.id))
    }
    window.addEventListener('knowit-tutorial-action',acted)
    return ()=>window.removeEventListener('knowit-tutorial-action',acted)
  },[here,step,guide,index,last,change])
  useEffect(()=>{heading.current?.focus({preventScroll:true})},[guide.id])
  const navigate=useNavigate()
  const nextId:Record<string,string>={welcome:'folders',folders:'reviewer',reviewer:'editor',editor:'format-flashcard','format-flashcard':'format-study_note','format-study_note':'mode-quick_review','mode-quick_review':'results'}
  const next=available.find(g=>g.id===nextId[guide.id] && state.entries[g.id]?.status!=='completed')
  const complete=celebrating || state.entries[guide.id]?.status==='completed'
  function restoreFocus(){
    const control=target ?? document.querySelector<HTMLElement>('main')
    if(control && control.tabIndex<0 && !control.hasAttribute('tabindex'))control.setAttribute('tabindex','-1')
    control?.focus({preventScroll:true})
  }
  function close(){restoreFocus();change(s=>({...s,active:''}))}
  const panel=<aside className="tutorial-panel" aria-label="Interactive tutorial" onKeyDown={e=>{if(e.key==='Escape')close()}}>
    <div className="tutorial-companion" data-mascot-host><Mascot variant={complete?'tabby-celebrating':guide.cat} size="small" reaction="hover"
      motion={pathname==='/app/study/session'?'still':complete?'hop':index%2?'sway':'peek'} /></div>
    <div className="tutorial-copy" key={index}><small>{complete?'Tutorial complete':'Step '+(index+1)+' of '+guide.steps.length}</small>
    <h2 ref={heading} tabIndex={-1}>{guide.title}</h2>
    <p id="tutorial-instruction" aria-live="polite">{complete?'Find your next guide in Help & Tutorials, or continue at your own pace.':step.text}</p>
    {!complete && !target && <p className="field-hint">{here?(step.path===editor?'Open Sections & questions to find the editor controls.':'This control is currently unavailable. Open the matching view or resume later.'):
      step.path===editor?'Open a reviewer in your library to continue.':step.path==='/app/study/session'?'Open a suitable session from Study to continue.':'Continue on the page for this step.'}</p>}
    <div className="tutorial-controls">
    {complete?<><Button size="normal" variant="secondary" onClick={close}>Done</Button>
      {next && <button onClick={()=>{const index=state.entries[next.id]?.step??0;change(mark(next,index,'in-progress',next.id));const path=next.steps[index].path;if(!onPath(path,pathname))navigate(entryPath(path))}}>{next.title}</button>}
      <Link onClick={close} to="/app/help">Help & Tutorials</Link></>:<>
      {index>0 && <button onClick={()=>change(mark(guide,index-1,'in-progress',guide.id))}>Previous</button>}
      {!here && <Link to={entryPath(step.path)}>Open {entryPath(step.path).split('/').pop()||'workspace'}</Link>}
      {target && <button onClick={()=>{if(!target.hasAttribute('tabindex') && target.tabIndex<0)target.setAttribute('tabindex','-1');target.focus();target.scrollIntoView({block:'center',behavior:'instant'})}}>Go to control</button>}
      {!step.action && <Button variant="secondary" disabled={!target} onClick={advance}>{last?'Finish guide':'Next step'}</Button>}
      <button onClick={close}>Resume later</button><button onClick={()=>{restoreFocus();change(mark(guide,index,'skipped',''))}}>Skip guide</button>
    </>}</div></div></aside>
  return <div className="tutorial-slot" ref={slot} style={{'--guide-offset':offset+'px'} as CSSProperties}>{panel}</div>
}
export function TutorialSurface() {
  const ctx=useContext(TutorialContext), {pathname}=useLocation()
  if(!ctx)return null
  const active=ctx.available.find(g=>g.id===ctx.state.active)
  const suggestion=ctx.available.find(g=>g.id===contextual(pathname))
  if(pathname===session && !active?.steps.some(s=>s.path===session))return null
  return <>{ctx.error && <p role="alert">Tutorial progress could not sync. <button onClick={ctx.retry}>Retry sync</button></p>}
    {active && ctx.state.entries[active.id] && (active.id==='admin')===pathname.startsWith('/admin')?
      <Walkthrough key={active.id} guide={active} index={ctx.state.entries[active.id].step}/>:
      suggestion && <Suggestion key={suggestion.id} guide={suggestion}/>}</>
}

