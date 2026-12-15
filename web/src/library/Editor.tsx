import { ReviewLink, Stage } from '../study/Mastery'
import { useSchedule } from '../study/useSchedule'
import { FormatArt } from './FormatArt'
import { Mascot } from '../components/Mascot'
import { Icon } from '../components/Icon'
import { TutorialHint } from '../tutorials/TutorialSurface'
import { tutorialAction } from '../tutorials/guides'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useSearchParams } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { Button } from '../components/ui/Button'
import { Input, Select, Textarea, Checkbox } from '../components/ui/Fields'
import { Dialog } from '../components/ui/Dialog'
import { message, persist, type Folder } from './data'
import { entryFormats, entryLabel, newKey, newQuestion, questionIssue, saveSnapshot, validate, type Material, type Question, type EntryFormat } from './material'
import { QuestionFields, QuestionPreview } from './QuestionFields'
import { QuestionJump } from '../components/QuestionJump'

const kinds=Object.keys(entryFormats) as EntryFormat[]

// Follow the section index without changing the document's persisted question order.
function questionOrder({sections,questions}:Material) {
  const groups = new Map<string|null,Question[]>([[null,[]]])
  for (const s of sections) groups.set(s.id,[])
  for (const q of questions) groups.get(q.section_id)?.push(q)
  return {groups, ordered:[...groups.values()].flat()}
}

export function Editor({initial,groups}:{initial:Material;groups:Folder[]}) {
  const {data:schedule,refresh:refreshSchedule}=useSchedule(initial.id??undefined)
  const [savedIds,setSavedIds]=useState(()=>new Map(initial.questions.map(q=>[q.id,q.id])))
  const [params]=useSearchParams()
  const [draft,setDraft]=useState(initial)
  const {groups:bySection,ordered}=useMemo(()=>questionOrder(draft),[draft])
  const [linked]=useState(()=>initial.questions.find(q=>q.id===params.get('question')) ?? ordered[0])
  const [baseline,setBaseline]=useState(initial)
  const [mode,setMode]=useState<'info'|'content'|'preview'>('content')
  const [section,setSection]=useState<string|null>(linked?.section_id ?? null)
  const [selected,setSelected]=useState<string|undefined>(linked?.id)
  const [renaming,setRenaming]=useState<string>()
  const list=useRef<HTMLDivElement>(null)
  const [format,setFormat]=useState<EntryFormat>('flashcard')
  const [choosing,setChoosing]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [confirmation,setConfirmation]=useState<{title:string;body:string;action:()=>void}|null>(null)
  const aliases=useRef(new Map<string,string>())
  const version=useRef(initial.version)
  const flight=useRef(false)
  const pending=useRef<{snapshot:Material;key:string}|null>(null)
  const dirty=draft!==baseline
  const blocker=useBlocker(dirty)
  const ready=useMemo(()=>saveSnapshot(draft,baseline),[draft,baseline])
  const index=ordered.findIndex(q=>validate(q))
  const unnamed=draft.sections.find(s=>!s.title.trim())
  const issue=index<0?undefined:questionIssue(ordered[index])
  const problem=!draft.title.trim()?'Enter a reviewer title.':unnamed?'Enter a section title.':issue?'Question '+(index+1)+': '+issue.message:''
  const unfinished=dirty && !!problem && ready!==draft
  useEffect(()=>{
    if(!dirty)return
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty])
  const save=useCallback(async ()=>{
      if(!dirty || busy || flight.current)return
      const operation=pending.current ?? (ready && {snapshot:ready,key:crypto.randomUUID()})
      if(!operation)return
      setError('')
      flight.current=true;setBusy(true)
      const resolve=(id:string)=>aliases.current.get(id) ?? id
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
        if(snapshot.questions.length!==baseline.questions.length ||
          snapshot.questions.some((q,i)=>q.id!==baseline.questions[i]?.id || q.properties.kind!==baseline.questions[i]?.properties.kind)){
          setSavedIds(new Map(snapshot.questions.map((q,i)=>[q.id,saved.questions[i].id])))
          refreshSchedule()
        }
        setBaseline(snapshot)
      } catch(e){
        // A PostgreSQL error confirms rollback. A transport error leaves the outcome unknown.
        if(e && typeof e==='object' && 'code' in e && /^[0-9A-Z]{5}$/.test(String(e.code)))pending.current=null
        setError(message(e))
      }
      finally {flight.current=false;setBusy(false)}
  },[ready,baseline,dirty,busy,refreshSchedule])
  useEffect(()=>{
    if(!ready || busy || error)return
    const timer=setTimeout(save,700)
    return ()=>clearTimeout(timer)
  },[save,ready,busy,error])
  const questions=bySection.get(section) ?? []
  const question=questions.find(q=>q.id===selected) ?? questions[0]
  const persistedId=savedIds.get(question?.id)
  const progress=schedule?.cards.find(c=>c.id===persistedId)
  const position=ordered.indexOf(question)
  const offset=position-questions.indexOf(question)
  const titles=new Map(draft.sections.map(s=>[s.id,s.title]))
  const topic=draft.sections.find(s=>s.id===section)
  useEffect(()=>{
    const rail=list.current
    const active=rail?.querySelector('button[aria-pressed=true]')
    if(!rail || !active)return
    const item=active.getBoundingClientRect(), bounds=rail.getBoundingClientRect()
    rail.scrollBy({left:Math.min(0,item.left-bounds.left)+Math.max(0,item.right-bounds.right),
      top:Math.min(0,item.top-bounds.top)+Math.max(0,item.bottom-bounds.bottom)})
  },[question?.id,position,mode,section])
  function openSection(id:string|null, entry=bySection.get(id)?.[0]) {
    setSection(id)
    setSelected(entry?.id)
    setRenaming(undefined)
    setChoosing(false)
  }
  function visit(q:Question) {
    setMode('content')
    openSection(q.section_id,q)
    requestAnimationFrame(()=>{
      const paper=document.querySelector('.editor-pane .entry-paper')
      if(!paper)return
      const top=paper.getBoundingClientRect().top
      if(top<0 || top>window.innerHeight-160)paper.scrollIntoView({block:'start'})
    })
  }
  function findProblem() {
    const missingTitle=!draft.title.trim()
    if(missingTitle)setMode('info')
    else if(unnamed){setMode('content');openSection(unnamed.id);setRenaming(unnamed.id)}
    else visit(ordered[index])
    const field=missingTitle?'.editor-pane input':unnamed?'.section-name input':`.entry-paper [name="${issue?.field}"]`
    requestAnimationFrame(()=>{
      const control=document.querySelector<HTMLElement>(field)
      control?.focus({preventScroll:true})
      control?.scrollIntoView({block:'center'})
    })
  }
  function saveNow(){
    if(!ready && !pending.current && unfinished)findProblem()
    else void save()
  }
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
    setDraft(d=>({...d,questions:[...d.questions,q]}));openSection(section,q)
    requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('.entry-paper textarea')?.focus())
  }
  const removeSection=()=>setConfirmation({title:'Delete section?',body:'Its questions will move to Unsectioned.',action:()=>{
    setDraft(d=>({...d,sections:d.sections.filter(s=>s.id!==section),questions:d.questions.map(q=>q.section_id===section?{...q,section_id:null}:q)}));setSection(null)
  }})
  return <div className="library-work editor-desk">
    <div className="editor-title" data-mascot-host>
      <div><Link className="text-link" to="/app/library">My library</Link>
      <PageHeading title={draft.title || 'Untitled reviewer'}/>
      <ReviewLink cards={schedule?.cards}/></div>
      <Mascot variant="tuxedo-laptop" size="small" placement="inline" reaction="hover"/>
      <Link className="btn btn-secondary" to={'/app/study?reviewer='+draft.id}><Icon name="play"/>Study</Link>
    </div>
    <div className="material-tools"><nav aria-label="Editor view">{(['info','content','preview'] as const).map(m=><Button id={'editor-'+m} key={m} variant={mode===m?'secondary':'ghost'} aria-pressed={mode===m} onClick={()=>{setMode(m);if(m==='preview')tutorialAction('preview-open')}}><Icon name={m==='info'?'settings':m==='preview'?'eye':'book'}/>{{info:'Details',content:'Sections & questions',preview:'Preview'}[m]}</Button>)}</nav>
    <div className="editor-save">
      <span className="save-status" data-state={busy?'pending':error?'error':unfinished?'incomplete':dirty?'dirty':'saved'} role="status">
        {busy?'Saving…':error?'Save failed':unfinished?'Incomplete draft':dirty?'Unsaved changes':'Saved'}
      </span>
      <Button disabled={!dirty} loading={busy} loadingLabel="Saving…" onClick={saveNow} aria-describedby={unfinished?'save-problem':undefined}>
        <Icon name="save" size={17}/>{error?'Retry save':'Save'}
      </Button>
    </div></div>
    {error && <div role="alert">{error} <Button variant="ghost" onClick={()=>window.location.reload()}>Reopen saved version</Button></div>}
    {unfinished && <div className="save-problem" id="save-problem">
      <div role="status"><strong>{problem}</strong>
        <p>{!ready && !busy && !error?'All other changes are saved. ':''}Unfinished edits are only in this tab.</p>
      </div>
      <Button variant="secondary" onClick={findProblem}>Go to issue</Button>
    </div>}
    {mode==='info'?<section className="editor-fields editor-pane"><Input label="Reviewer title" maxLength={200} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/>
      <Textarea label="Description" value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/>
      <Select label="Folder" value={draft.folder_id ?? ''} onChange={e=>setDraft({...draft,folder_id:e.target.value || null})}><option value="">Unfiled</option>{groups.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</Select>
      <Input label="Tags" hint="Separate tags with commas." value={draft.tags.join(',')} onChange={e=>setDraft({...draft,tags:e.target.value?e.target.value.split(','):[]})}/>
      <Checkbox label="Favorite reviewer" checked={draft.is_favorite} onChange={e=>setDraft({...draft,is_favorite:e.target.checked})}/>
      <Checkbox label="Archived reviewer" checked={!!draft.archived_at} onChange={e=>setDraft({...draft,archived_at:e.target.checked?new Date().toISOString():null})}/>
    </section>:<div className="editor-spread"><aside className="topic-index"><h2>Sections</h2><nav aria-label="Reviewer sections">
      {[{id:null,title:'Unsectioned'},...draft.sections].map(s=><Button key={s.id ?? 'root'} aria-pressed={section===s.id} variant={section===s.id?'secondary':'ghost'} onClick={()=>{if(s.id!==section)openSection(s.id)}}><Icon name="bookmarks" size={16}/>{s.title || 'Untitled section'}</Button>)}</nav>
      {mode==='content' && <Button variant="secondary" onClick={()=>{const s={id:newKey(),title:'New section'};setDraft({...draft,sections:[...draft.sections,s]});setSection(s.id);setRenaming(s.id)}}><Icon name="plus"/>Add section</Button>}
      {mode==='content' && question && <><h2 className="question-count">Questions & notes · {questions.length}</h2>
        <div className="leaf-list" role="group" aria-label="Question collection" ref={list}>
          {questions.map((q,i)=><button key={q.id} aria-pressed={question.id===q.id} onClick={()=>visit(q)}>
            <FormatArt format={q.properties.kind==='study_note'?'study_note':q.format}/>
            <span><small>{offset+i+1} · {entryLabel(q)}{validate(q)?' · Incomplete':''}</small><span>{q.prompt||'Untitled'}</span></span>
          </button>)}
        </div>
        <details className="live-leaf"><summary>Live preview</summary>
        <QuestionPreview key={question.id} q={question}/>
      </details></>}
      </aside><section className="editor-pane editor-fields" key={mode} data-view={mode}>
      {mode==='preview'?<><h2>{topic?.title ?? 'Unsectioned'}</h2>{questions.length?questions.map(q=><QuestionPreview key={q.id} q={q}/>):<p>This section has no questions yet.</p>}</>:<>
      {topic && <div className="section-name" key={topic.id}>
        {renaming===topic.id || !topic.title.trim() ? <>
          <Input label="Section title" maxLength={200} autoFocus={renaming===topic.id} onFocus={e=>e.target.select()} value={topic.title}
            onKeyDown={e=>{if(e.key==='Enter' && !e.nativeEvent.isComposing && topic.title.trim())setRenaming(undefined)}}
            onChange={e=>setDraft({...draft,sections:draft.sections.map(s=>s.id===section?{...s,title:e.target.value}:s)})}/>
          <Button variant="secondary" disabled={!topic.title.trim()} onClick={()=>setRenaming(undefined)}>Done renaming</Button>
        </> : <><h2>{topic.title}</h2><Button variant="secondary" onClick={()=>setRenaming(topic.id)}><Icon name="pencil" size={16}/>Rename section</Button></>}
        <details className="section-tools"><summary>Organize section</summary><div className="material-actions"><Button variant="ghost" disabled={draft.sections[0]===topic} onClick={()=>reorder('sections',topic.id,-1)}>Section up</Button><Button variant="ghost" disabled={draft.sections.at(-1)===topic} onClick={()=>reorder('sections',topic.id,1)}>Section down</Button><Button variant="ghost" onClick={removeSection}>Delete section</Button></div></details></div>}
      <div className="insert-toolbar" role="group" aria-label="New question">
        <div className="material-actions">
          <Button id="entry-format" variant="ghost" value={format} aria-expanded={!question||choosing}
            aria-controls="format-list" onClick={()=>{
              if(question)setChoosing(!choosing)
              else document.querySelector<HTMLButtonElement>('#format-list [aria-pressed=true]')?.focus()
            }}>
            <small>New</small><FormatArt key={format} format={format}/>{entryFormats[format]}{question && <Icon name="down"/>}
          </Button>
          <TutorialHint id={'format-'+format}/>
          <Button onClick={addQuestion}><Icon name="plus"/>Add question</Button>
        </div>
        <div id="format-list" hidden={!!question && !choosing} className="format-picker" role="group" aria-label="Question format">
          {kinds.map(kind=><button key={kind} type="button" value={kind} aria-pressed={format===kind} onClick={()=>setFormat(kind)}>
            <FormatArt format={kind}/>{entryFormats[kind]}
          </button>)}
        </div>
      </div>
      {question?<><div className="material-tools entry-heading">
          <h2 aria-live="polite">{entryLabel(question)}<span className="sr-only"> {position+1} of {ordered.length}</span></h2>
          {progress && <small><Stage stage={progress.mastery}/>{progress.next_review_at && ' · Review '+new Date(progress.next_review_at).toLocaleDateString()}</small>}
          <nav className="page-index" aria-label="Question pages">
            {ordered.length>1 && <Button variant="secondary" aria-label="Previous question" disabled={position===0} onClick={()=>visit(ordered[position-1])}><Icon name="previous" size={16}/><span>Previous</span></Button>}
            <QuestionJump index={position} onJump={i=>visit(ordered[i])}
              labels={ordered.map(q=>(q.section_id?(titles.get(q.section_id) || 'Untitled section').slice(0,36)+' · ':'')+(q.prompt.trim() || entryLabel(q)).slice(0,80))}/>
            {ordered.length>1 && <Button variant="secondary" aria-label="Next question" disabled={position===ordered.length-1} onClick={()=>visit(ordered[position+1])}><span>Next</span><Icon name="next" size={16}/></Button>}
          </nav>
        </div>
        {dirty && validate(question) && <p className="field-error">{validate(question)}</p>}
        <QuestionFields key={question.id} q={question} change={update}/>
        <Select label="Move question to section" value={section ?? ''} onChange={e=>{const dest=e.target.value || null;update({...question,section_id:dest});openSection(dest,question)}}><option value="">Unsectioned</option>{draft.sections.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</Select>
        <div className="material-actions entry-tools"><Button variant="secondary" disabled={questions[0]===question} onClick={()=>reorder('questions',question.id,-1)}><Icon name="down" />Move up</Button><Button variant="secondary" disabled={questions.at(-1)===question} onClick={()=>reorder('questions',question.id,1)}><Icon name="down"/>Move down</Button>
        <Button variant="secondary" onClick={()=>{const copy={...question,id:newKey()};const rows=[...draft.questions];rows.splice(rows.indexOf(question)+1,0,copy);setDraft({...draft,questions:rows});setSelected(copy.id)}}><Icon name="copy"/>Duplicate question</Button>
        <Button variant="ghost" onClick={()=>setConfirmation({title:'Delete question?',body:'Its saved progress and study answers are also removed when your changes save.',action:()=>{
          const i=questions.indexOf(question)
          setSelected((questions[i+1] ?? questions[i-1])?.id)
          setDraft(d=>({...d,questions:d.questions.filter(q=>q.id!==question.id)}))
        }})}><Icon name="bin"/>Delete question</Button></div></>:<p className="field-hint">Choose a format for your first entry.</p>}</>}
      </section></div>}
    <Dialog open={!!confirmation} title={confirmation?.title ?? 'Confirm deletion'} description={confirmation?.body} onClose={()=>setConfirmation(null)}><Button variant="danger" onClick={()=>{confirmation?.action();setConfirmation(null)}}>Delete</Button></Dialog>
    <Dialog open={blocker.state==='blocked'} title="Leave unsaved changes?" description="Stay here to finish saving, or leave this draft." onClose={()=>blocker.reset?.()}><div className="material-actions"><Button onClick={()=>blocker.reset?.()}>Keep editing</Button><Button variant="danger" onClick={()=>blocker.proceed?.()}>Leave editor</Button></div></Dialog>
  </div>
}
