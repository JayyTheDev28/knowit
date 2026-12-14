import { useContext } from 'react'
import { useNavigate } from 'react-router'
import { TutorialContext } from './context'
import { entryPath, type Guide } from './guides'
import { mark } from './progress'
import { Icon } from '../components/Icon'
import { PageHeading } from '../components/PageHeading'
import { Button } from '../components/ui/Button'
import { Checkbox } from '../components/ui/Fields'

export function HelpPage(){
  const ctx=useContext(TutorialContext), navigate=useNavigate()
  if(!ctx)return <p role="status">Your profile is unavailable. Reopen Help after your account loads.</p>
  const {available,state,change}=ctx
  function begin(guide:Guide,restart=false){
    const entry=state.entries[guide.id]
    const index=!restart && entry?.status==='in-progress'?entry.step:0
    change(mark(guide,index,'in-progress',guide.id))
    navigate(entryPath(guide.steps[index].path))
  }
  const basics=['welcome','folders','reviewer','editor','mode-quick_review','results']
  const completed=basics.filter(id=>state.entries[id]?.status==='completed').length
  return <div className="tutorial-library"><PageHeading title="Help & Tutorials" description="Choose a short guide to use alongside your own work."/>
    <section><h2>Getting started</h2><progress aria-label="Introductory guides completed" value={completed} max={basics.length}/><p>{completed} of {basics.length} introductory guides completed.</p>
    <Button variant="secondary" onClick={()=>{
      change(s=>{const entries={...s.entries};for(const id of basics)delete entries[id];return {...s,entries}})
      begin(available.find(g=>g.id==='welcome')!,true)
    }}>Restart onboarding</Button></section>
    <Checkbox label="Suggest tutorials when I encounter a feature" checked={state.suggestions} onChange={e=>{const suggestions=e.target.checked;change(s=>({...s,suggestions}))}}/>
    {[...new Set(available.map(g=>g.group))].map(group=><section key={group}><h2>{group==='Getting started'?'Workspace':group}</h2><ul>{available.filter(g=>g.group===group).map(g=>{
      const status=state.entries[g.id]?.status
      return <li key={g.id} data-status={status}><span>{g.title}<small>{status==='completed'?'Completed':status==='skipped'?'Skipped':status==='in-progress'?'In progress':'Not started'}</small></span>
      <button aria-label={(status==='in-progress'?'Resume ':status==='completed'?'Replay ':'Start ')+g.title} onClick={()=>begin(g)}><Icon name={status==='completed'?'flip':'play'} size={16}/>{status==='in-progress'?'Resume':status==='completed'?'Replay':'Start'}</button></li>
    })}</ul></section>)}</div>
}
