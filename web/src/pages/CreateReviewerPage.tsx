import { tutorialAction } from '../tutorials/guides'
import { useCallback, useEffect, useState } from 'react'
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router'
import { useResource, folders, documentById, persist, message, type Folder } from '../library/data'
import { blank } from '../library/material'
import { Editor } from '../library/Editor'
import { PageHeading } from '../components/PageHeading'
import { Button } from '../components/ui/Button'
import { Input, Select, Textarea } from '../components/ui/Fields'
import { LoadingState, ErrorState } from '../components/ui/States'
import { Dialog } from '../components/ui/Dialog'
import { Mascot } from '../components/Mascot'

function NewReviewer({groups}:{groups:Folder[]}) {
  const navigate=useNavigate()
  const [params]=useSearchParams()
  const [draft,setDraft]=useState(()=>blank(params.get('folder')))
  const [key]=useState(()=>crypto.randomUUID())
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  const dirty=Boolean(draft.title || draft.description)
  const [destination,setDestination]=useState('')
  const blocker=useBlocker(dirty && !destination)
  useEffect(()=>{if(destination)navigate(destination,{replace:true})},[destination,navigate])
  useEffect(()=>{
    if(!dirty || destination)return
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty,destination])
  return <><form className="editor-pane editor-fields" onSubmit={async e=>{
    e.preventDefault();if(busy || !draft.title.trim())return
    setBusy(true);setError('')
    try{const result=await persist(draft,key);tutorialAction('reviewer-created');setDestination('/app/reviewers/'+result.id)}
    catch(err){setError(message(err));setBusy(false)}
  }}><Input label="Reviewer title" disabled={busy} required maxLength={200} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/>
    <Textarea label="Description" disabled={busy} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/>
    <Select label="Folder" disabled={busy} value={draft.folder_id ?? ''} onChange={e=>setDraft({...draft,folder_id:e.target.value || null})}><option value="">Unfiled</option>{groups.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</Select>
    {error && <p role="alert">{error}</p>}<Button type="submit" disabled={!draft.title.trim()} loading={busy} loadingLabel="Creating…">Create reviewer</Button>
  </form><Dialog open={blocker.state==='blocked'} title="Leave this new reviewer?" description="The reviewer has not been created yet." onClose={()=>blocker.reset?.()}><div className="material-actions"><Button onClick={()=>blocker.reset?.()}>Keep editing</Button><Button variant="danger" onClick={()=>blocker.proceed?.()}>Leave</Button></div></Dialog></>
}
export default function CreateReviewerPage(){
  const {id}=useParams()
  const load=useCallback(async (owner:string)=>{const [groups,doc]=await Promise.all([folders(owner),id?documentById(id):null]);return {groups,doc}},[id])
  const {data,error,refresh}=useResource(load)
  if(id && data?.doc)return <Editor key={id} initial={data.doc} groups={data.groups}/>
  return <><div className="settings-heading" data-mascot-host><PageHeading title={id?'Open reviewer':'Create reviewer'} description="Start with a title, then organize your notes and questions."/><Mascot variant="tabby-reading" size="small" placement="empty" reaction="hover"/></div>
    {error?<ErrorState description={error} onRetry={refresh}/>:!data?<LoadingState/>:<NewReviewer groups={data.groups}/>}</>
}
