import { TutorialHint } from '../tutorials/TutorialSurface'
import { tutorialAction } from '../tutorials/guides'
import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useSearchParams } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { Button } from '../components/ui/Button'
import { Input, Select, Textarea, Checkbox } from '../components/ui/Fields'
import { Dialog } from '../components/ui/Dialog'
import { message, persist, type Folder } from './data'
import { entryFormats, entryLabel, newKey, newQuestion, validate, type Material, type Question, type EntryFormat } from './material'
import { QuestionFields, QuestionPreview } from './QuestionFields'

export function Editor({initial,groups}:{initial:Material;groups:Folder[]}) {
  const [params]=useSearchParams()
  const linked=initial.questions.find(q=>q.id===params.get('question'))
  const [draft,setDraft]=useState(initial)
  const [baseline,setBaseline]=useState(initial)
  const [mode,setMode]=useState<'info'|'content'|'preview'>(linked || initial.questions.length?'content':'info')
  const [section,setSection]=useState<string|null>(linked?.section_id ?? null)
  const [selected,setSelected]=useState<string|undefined>(linked?.id)
  const [format,setFormat]=useState<EntryFormat>('flashcard')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [confirmation,setConfirmation]=useState<{title:string;body:string;action:()=>void}|null>(null)
  const aliases=useRef(new Map<string,string>())
  const version=useRef(initial.version)
  const flight=useRef(false)
  const pending=useRef<{snapshot:Material;key:string}|null>(null)
  const dirty=draft!==baseline
  const blocker=useBlocker(dirty)
  const index=draft.questions.findIndex(q=>validate(q))
  const problem=!draft.title.trim()?'Enter a reviewer title.':draft.sections.some(s=>!s.title.trim())?'Name each section.':index>=0?'Question '+(index+1)+': '+validate(draft.questions[index]):''
  useEffect(()=>{
    if(!dirty)return
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty])
  useEffect(()=>{
    if(!dirty || problem || busy || error)return
    const timer=setTimeout(async ()=>{
      if(flight.current)return
      flight.current=true;setBusy(true)
      const resolve=(id:string)=>aliases.current.get(id) ?? id
      const operation=pending.current ?? {snapshot:draft,key:crypto.randomUUID()}
      pending.current=operation
      const snapshot=operation.snapshot
      try {
        const saved=await persist({...snapshot,version:version.current,sections:snapshot.sections.map(s=>({...s,id:resolve(s.id)})),
          questions:snapshot.questions.map(q=>({...q,id:resolve(q.id),section_id:q.section_id && resolve(q.section_id)}))},operation.key)
        snapshot.sections.forEach((s,i)=>aliases.current.set(s.id,saved.sections[i].id))
        snapshot.questions.forEach((q,i)=>aliases.current.set(q.id,saved.questions[i].id))
        version.current=saved.version
        pending.current=null
        if(snapshot.sections.some(s=>!baseline.sections.some(old=>old.id===s.id)))tutorialAction('section-saved')
        for(const q of snapshot.questions){
          const previous=baseline.questions.find(row=>row.id===q.id)
          if(!previous || previous.prompt!==q.prompt || previous.answer!==q.answer || previous.properties!==q.properties){
            tutorialAction('entry-'+(q.properties.kind==='study_note'?'study_note':q.format))
            if(q.properties.kind!=='study_note')tutorialAction('question-saved')
          }
        }
        setBaseline(snapshot)
      } catch(e){
        // A PostgreSQL error confirms rollback. A transport error leaves the outcome unknown.
        if(e && typeof e==='object' && 'code' in e && /^[0-9A-Z]{5}$/.test(String(e.code)))pending.current=null
        setError(message(e))
      }
      finally {flight.current=false;setBusy(false)}
    },700)
    return ()=>clearTimeout(timer)
  },[draft,baseline,dirty,problem,busy,error])
  const questions=draft.questions.filter(q=>q.section_id===section)
  const question=questions.find(q=>q.id===selected) ?? questions[0]
  const topic=draft.sections.find(s=>s.id===section)
  function update(q:Question){setDraft(d=>({...d,questions:d.questions.map(old=>old.id===q.id?q:old)}))}
  function reorder(kind:'questions'|'sections',id:string,delta:number) {
    setDraft(d=>{
      const rows=[...d[kind]]
      const siblings=kind==='questions'?d.questions.filter(q=>q.section_id===section):d.sections
      const neighbor=siblings[siblings.findIndex(r=>r.id===id)+delta]
      if(!neighbor)return d
      const a=rows.findIndex(r=>r.id===id), b=rows.findIndex(r=>r.id===neighbor.id)
      ;[rows[a],rows[b]]=[rows[b],rows[a]]
      return {...d,[kind]:rows}
    })
  }
  function addQuestion(){
    const q=newQuestion(format,section)
    setDraft(d=>({...d,questions:[...d.questions,q]}));setSelected(q.id)
  }
  const removeSection=()=>setConfirmation({title:'Delete section?',body:'Its questions will move to Unsectioned.',action:()=>{
    setDraft(d=>({...d,sections:d.sections.filter(s=>s.id!==section),questions:d.questions.map(q=>q.section_id===section?{...q,section_id:null}:q)}));setSection(null)
  }})
  return <div className="library-work">
    <Link className="text-link" to="/app/library">My library</Link>
    <PageHeading title={draft.title || 'Untitled reviewer'} description="Reviewer editor"/>
    <div className="material-tools"><nav aria-label="Editor view">{(['info','content','preview'] as const).map(m=><Button id={'editor-'+m} key={m} variant={mode===m?'secondary':'ghost'} aria-pressed={mode===m} onClick={()=>{setMode(m);if(m==='preview')tutorialAction('preview-open')}}>{{info:'Details',content:'Sections & questions',preview:'Preview'}[m]}</Button>)}</nav>
    <span className="save-status" role="status">{busy?'Saving…':error?'Save failed':dirty?'Unsaved changes':'Saved'}</span></div>
    {error && <div role="alert">{error} <Button variant="secondary" onClick={()=>setError('')}>Retry save</Button> <Button variant="ghost" onClick={()=>window.location.reload()}>Reopen saved version</Button></div>}
    {dirty && problem && <p className="field-hint">{problem}</p>}
    {mode==='info'?<section className="editor-fields editor-pane"><Input label="Reviewer title" maxLength={200} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/>
      <Textarea label="Description" value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/>
      <Select label="Folder" value={draft.folder_id ?? ''} onChange={e=>setDraft({...draft,folder_id:e.target.value || null})}><option value="">Unfiled</option>{groups.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</Select>
      <Input label="Tags" hint="Separate tags with commas." value={draft.tags.join(',')} onChange={e=>setDraft({...draft,tags:e.target.value?e.target.value.split(','):[]})}/>
      <Checkbox label="Favorite reviewer" checked={draft.is_favorite} onChange={e=>setDraft({...draft,is_favorite:e.target.checked})}/>
      <Checkbox label="Archived reviewer" checked={!!draft.archived_at} onChange={e=>setDraft({...draft,archived_at:e.target.checked?new Date().toISOString():null})}/>
    </section>:<div className="editor-spread"><aside className="topic-index"><h2>Sections</h2><nav aria-label="Reviewer sections">
      {[{id:null,title:'Unsectioned'},...draft.sections].map(s=><Button key={s.id ?? 'root'} variant={section===s.id?'secondary':'ghost'} onClick={()=>{setSection(s.id);setSelected(undefined)}}>{s.title || 'Untitled section'}</Button>)}</nav>
      {mode==='content' && <Button variant="secondary" onClick={()=>{const s={id:newKey(),title:'New section'};setDraft({...draft,sections:[...draft.sections,s]});setSection(s.id)}}>Add section</Button>}
      </aside><section className="editor-pane editor-fields" key={mode}>
      {mode==='preview'?<><h2>{topic?.title ?? 'Unsectioned'}</h2>{questions.length?questions.map(q=><QuestionPreview key={q.id} q={q}/>):<p>This section has no questions yet.</p>}</>:<>
      {topic && <><Input label="Section title" maxLength={200} value={topic.title} onChange={e=>setDraft({...draft,sections:draft.sections.map(s=>s.id===section?{...s,title:e.target.value}:s)})}/>
        <div className="material-actions"><Button variant="ghost" disabled={draft.sections[0]===topic} onClick={()=>reorder('sections',topic.id,-1)}>Section up</Button><Button variant="ghost" disabled={draft.sections.at(-1)===topic} onClick={()=>reorder('sections',topic.id,1)}>Section down</Button><Button variant="ghost" onClick={removeSection}>Delete section</Button></div></>}
      <div className="material-actions"><Select id="entry-format" label="Question format" value={format} onChange={e=>setFormat(e.target.value as EntryFormat)}>{Object.entries(entryFormats).map(([k,v])=><option key={k} value={k}>{v}</option>)}</Select><TutorialHint id={'format-'+format}/><Button onClick={addQuestion}>Add question</Button></div>
      {question?<><Select label="Question to edit" value={question.id} onChange={e=>setSelected(e.target.value)}>{questions.map((q,i)=><option key={q.id} value={q.id}>{i+1}. {q.prompt || entryLabel(q)}</option>)}</Select>
        <div className="material-tools"><h2>{entryLabel(question)}</h2><span>{questions.indexOf(question)+1} of {questions.length}</span></div>
        <QuestionFields key={question.id} q={question} change={update}/>
        <Select label="Move question to section" value={section ?? ''} onChange={e=>{const dest=e.target.value || null;update({...question,section_id:dest});setSection(dest);setSelected(question.id)}}><option value="">Unsectioned</option>{draft.sections.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</Select>
        <div className="material-actions"><Button variant="secondary" disabled={questions[0]===question} onClick={()=>reorder('questions',question.id,-1)}>Move up</Button><Button variant="secondary" disabled={questions.at(-1)===question} onClick={()=>reorder('questions',question.id,1)}>Move down</Button>
        <Button variant="secondary" onClick={()=>{const copy={...question,id:newKey()};const rows=[...draft.questions];rows.splice(rows.indexOf(question)+1,0,copy);setDraft({...draft,questions:rows});setSelected(copy.id)}}>Duplicate question</Button>
        <Button variant="ghost" onClick={()=>setConfirmation({title:'Delete question?',body:'Its saved progress and study answers are also removed when your changes save.',action:()=>setDraft(d=>({...d,questions:d.questions.filter(q=>q.id!==question.id)}))})}>Delete question</Button></div></>:<p>Add the first question to this section.</p>}</>}
      </section></div>}
    <Dialog open={!!confirmation} title={confirmation?.title ?? 'Confirm deletion'} description={confirmation?.body} onClose={()=>setConfirmation(null)}><Button variant="danger" onClick={()=>{confirmation?.action();setConfirmation(null)}}>Delete</Button></Dialog>
    <Dialog open={blocker.state==='blocked'} title="Leave unsaved changes?" description="Stay here to finish saving, or leave this draft." onClose={()=>blocker.reset?.()}><div className="material-actions"><Button onClick={()=>blocker.reset?.()}>Keep editing</Button><Button variant="danger" onClick={()=>blocker.proceed?.()}>Leave editor</Button></div></Dialog>
  </div>
}
