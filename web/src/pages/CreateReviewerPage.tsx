import { tutorialAction } from '../tutorials/guides'
import { useCallback, useEffect, useState } from 'react'
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router'
import { useResource, folders, documentById, persist, message, type Folder } from '../library/data'
import { blank } from '../library/material'
import { Editor } from '../library/Editor'
import { PageHeading } from '../components/PageHeading'
import { Button } from '../components/ui/Button'
import { TutorialSurface } from '../tutorials/TutorialSurface'
import { Cover } from '../library/StudyMaterials'
import { Input, Textarea, Checkbox } from '../components/ui/Fields'
import { LoadingState, ErrorState } from '../components/ui/States'
import { Dialog } from '../components/ui/Dialog'
import { Mascot } from '../components/Mascot'

function NewReviewer({groups}:{groups:Folder[]}) {
  const navigate=useNavigate()
  const [params]=useSearchParams()
  const [draft,setDraft]=useState(()=>blank(params.get('folder')))
  const [key]=useState(()=>crypto.randomUUID())
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  const dirty=Boolean(draft.title || draft.description || draft.tags.length || draft.is_favorite || draft.folder_id!==params.get('folder'))
  const [destination,setDestination]=useState('')
  const blocker=useBlocker(dirty && !destination)
  useEffect(()=>{if(destination)navigate(destination,{replace:true})},[destination,navigate])
  useEffect(()=>{
    if(!dirty || destination)return
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty,destination])
  const folder=groups.find(f=>f.id===draft.folder_id)
  return <><Dialog open={blocker.state==='unblocked'} title="Create reviewer" onClose={()=>{if(!busy)navigate('/app/library')}}>
    <TutorialSurface/>
    <form className="new-notebook editor-fields" data-creating={busy} onSubmit={async e=>{
    e.preventDefault();if(busy || !draft.title.trim())return
    setBusy(true);setError('')
    try{const result=await persist(draft,key);tutorialAction('reviewer-created');setDestination('/app/reviewers/'+result.id)}
    catch(err){setError(message(err));setBusy(false)}
  }}>
    <div className="cover-proof" data-mascot-host>
      <Mascot variant={folder?'tabby-waving':'tuxedo-waving'} size="small" placement="perch" motion="peek" reaction="hover"/>
      <Cover key={draft.folder_id} title={draft.title.trim()||'Untitled reviewer'} folder={folder?.name??'Unfiled'} subject={draft.folder_id??'unfiled'}/>
    </div>
    <div className="editor-fields">
      <Input label="Reviewer title" disabled={busy} required maxLength={200} placeholder="e.g. Marine biology" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/>
      {!!groups.length && <fieldset disabled={busy}><legend>Folder</legend><div className="folder-choices">
        {[{id:null,name:'Unfiled'},...groups].map(group=><Button key={group.id??'none'} variant="secondary"
          aria-pressed={draft.folder_id===group.id} onClick={()=>setDraft({...draft,folder_id:group.id})}>{group.name}</Button>)}
      </div></fieldset>}
      <details><summary>Optional details</summary>
        <Textarea label="Description" disabled={busy} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/>
        <Input label="Tags" disabled={busy} hint="Separate tags with commas." value={draft.tags.join(',')} onChange={e=>setDraft({...draft,tags:e.target.value?e.target.value.split(','):[]})}/>
        <Checkbox label="Favorite reviewer" disabled={busy} checked={draft.is_favorite} onChange={e=>setDraft({...draft,is_favorite:e.target.checked})}/>
      </details>
      {error && <p role="alert">{error}</p>}<Button type="submit" disabled={!draft.title.trim()} loading={busy} loadingLabel="Creating…">Create reviewer</Button>
    </div>
  </form></Dialog><Dialog open={blocker.state==='blocked'} title="Leave this new reviewer?" description="The reviewer has not been created yet." onClose={()=>blocker.reset?.()}><div className="material-actions"><Button onClick={()=>blocker.reset?.()}>Keep editing</Button><Button variant="danger" onClick={()=>blocker.proceed?.()}>Leave</Button></div></Dialog></>
}
export default function CreateReviewerPage(){
  const {id}=useParams()
  const load=useCallback(async (owner:string)=>{const [groups,doc]=await Promise.all([folders(owner),id?documentById(id):null]);return {groups,doc}},[id])
  const {data,error,refresh}=useResource(load)
  if(id && data?.doc)return <Editor key={id} initial={data.doc} groups={data.groups}/>
  if(!id && data)return <><h1 className="sr-only">Create reviewer</h1><NewReviewer groups={data.groups}/></>
  return <><div className="settings-heading" data-mascot-host><PageHeading title={id?'Open reviewer':'Create reviewer'}/><Mascot variant="tabby-reading" size="small" placement="empty" reaction="hover"/></div>
    {error?<ErrorState description={error} onRetry={refresh}/>:<LoadingState/>}</>
}
